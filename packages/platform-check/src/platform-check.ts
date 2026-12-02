import { readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

import { findUpPackage } from '@simbo/find-up-package';
import { findMonorepoRoot, getWorkspacePaths } from '@simbo/monorepo-utils';
import semver from 'semver';
import typescript from 'typescript';

import { compareTargets } from './compare-targets.js';
import { loadCompatData } from './compat-data.js';
import {
  checkDataPackage,
  describeDataPackage,
  fetchRegistryPackage,
  findBrowserslistDataPackages,
  findOwnDataPackages,
} from './data-packages.js';
import { getExpectedTargets, getUnknownKeys, getUnmapped } from './expected-targets.js';
import type { Manifest } from './internal.types.js';
import { checkEngines, checkNvmrc, checkTypesNode } from './node-checks.js';
import { fetchNodeSchedule, getNodeSupport, toIsoDate } from './node-schedule.js';
import { validateOptions } from './options-schema.js';
import type {
  CompatData,
  DataPackage,
  DroppedNodeLine,
  FetchFn,
  Finding,
  InstalledPackage,
  LibException,
  NodeSchedule,
  NodeSupport,
  Options,
  Platform,
  PlatformCheckResult,
  PlatformTargets,
  RegistryPackage,
} from './platform-check.types.js';
import {
  expandEsLibs,
  formatTarget,
  getTypeScriptEsLibs,
  getTypeScriptTargets,
  readConfiguredTargets,
  readTsconfig,
} from './typescript-libs.js';

const TSCONFIG_FILES = ['tsconfig.json', 'tsconfig.build.json'];

/**
 * Checks whether the Node.js and ECMAScript platform targets of a repository
 * are still current.
 *
 * It checks `engines.node`, `@types/node` and `.nvmrc` against the Node.js
 * release schedule, and the `lib`, `target` and `resolveJsonModule` of shared
 * TypeScript configurations and of all workspaces against the APIs and syntax
 * that the supported environments have: the lowest supported Node.js version
 * and Baseline Widely Available browsers.
 *
 * It runs from the monorepo root, or from the nearest package at or above the
 * working directory if there is no monorepo.
 *
 * @param options - The options of the check.
 * @returns The result with all findings; empty findings mean everything is current.
 * @throws {ValidationError} If the options are invalid.
 * @throws {Error} If there is no package, data cannot be fetched, or a configuration cannot be read.
 */
export async function platformCheck(options: Options = {}): Promise<PlatformCheckResult> {
  const { workingDir, date, nvmrc, droppedNodeLines, presets, workspaces, libExceptions, maxDataAge, fetch } =
    validateOptions(options);

  const monorepoRoot = await findMonorepoRoot({ workingDir });
  const root = monorepoRoot ?? (await findUpPackage({ workingDir }))?.path;
  if (root === undefined) throw new Error(`No package.json found in ${workingDir} or above`);
  const manifests = await readManifests(root, monorepoRoot !== undefined);

  const [schedule, compatData, esLibs, data] = await Promise.all([
    fetchNodeSchedule(fetch),
    loadCompatData(date),
    getTypeScriptEsLibs(),
    readDataPackages(manifests, fetch),
  ]);
  const support = getNodeSupport(schedule, date);
  const dropped = droppedNodeLines.map(line => line.major).filter(major => support.maintained.includes(major));

  // Node.js versions
  const node = checkNodeVersions(manifests, schedule, date, support, dropped);
  const findings = [...node.findings];
  if (nvmrc !== false) {
    const content = await readOptional(join(root, nvmrc));
    if (content !== undefined) findings.push(...checkNvmrc(nvmrc, content, support));
  }
  const lowestVersion = [...node.minVersions.values()].toSorted(semver.compare).at(0);

  // TypeScript settings
  const getExpected = createExpectedTargets(compatData, esLibs);
  const expected: PlatformCheckResult['expected'] = {};
  const presetFindings = await Promise.all(
    presets.map(async ({ config, platform }) => {
      const targets = getExpected(platform, lowestVersion);
      expected[platform] = targets;
      return compareTargets(config, targets, await readConfiguredTargets(config, root), { reportBehind: true });
    }),
  );
  findings.push(...presetFindings.flat());
  if (workspaces) {
    const workspaceFindings = await Promise.all(
      manifests.map(async manifest => {
        const platform = getPlatform(manifest.packageJson);
        // Workspaces without a valid `engines.node` have an engines finding already.
        if (platform === undefined || (platform !== 'browser' && !node.minVersions.has(manifest.path))) return [];
        const getTargets = (configPlatform: Platform): PlatformTargets =>
          getExpected(configPlatform, node.minVersions.get(manifest.path) ?? lowestVersion);
        return checkWorkspaceTargets(manifest, platform, getTargets, libExceptions);
      }),
    );
    findings.push(...workspaceFindings.flat());
  }

  findings.push(
    ...checkMapping(esLibs, compatData),
    ...checkConfiguration(droppedNodeLines, support, libExceptions, manifests),
    ...data.flatMap(entry => checkDataPackage(entry, date, maxDataAge)),
  );

  return {
    date: toIsoDate(date),
    node: { ...support, dropped, lowestVersion },
    typescript: { version: typescript.version, esLibs },
    expected,
    data,
    findings,
  };
}

/**
 * Finds the installed data packages and looks up their registry data, once
 * per package name.
 *
 * @param manifests - The manifests, whose directories resolve `browserslist`.
 * @param fetchFn - The function to fetch the registry data with.
 * @returns The version information of the data packages.
 */
async function readDataPackages(manifests: Manifest[], fetchFn: FetchFn): Promise<DataPackage[]> {
  const installed: InstalledPackage[] = [
    ...(await findOwnDataPackages()),
    ...(await findBrowserslistDataPackages(manifests.map(manifest => manifest.absolutePath))),
  ];
  const registry = new Map<string, Promise<RegistryPackage>>();
  for (const { name } of installed) {
    if (!registry.has(name)) registry.set(name, fetchRegistryPackage(name, fetchFn));
  }
  return Promise.all(
    installed.map(async entry =>
      describeDataPackage(entry, await (registry.get(entry.name) as Promise<RegistryPackage>)),
    ),
  );
}

/**
 * Checks `engines.node` and `@types/node` of all manifests and collects the
 * minimum Node.js version of each.
 *
 * @param manifests - The manifests.
 * @param schedule - The Node.js release schedule.
 * @param date - The date to check against.
 * @param support - The maintained release lines.
 * @param dropped - Maintained release lines that are deliberately not supported.
 * @returns The findings and the minimum Node.js versions by manifest path.
 */
function checkNodeVersions(
  manifests: Manifest[],
  schedule: NodeSchedule,
  date: Date,
  support: NodeSupport,
  dropped: number[],
): { findings: Finding[]; minVersions: Map<string, string> } {
  const supported = { ...support, maintained: support.maintained.filter(major => !dropped.includes(major)) };
  const findings: Finding[] = [];
  const minVersions = new Map<string, string>();
  for (const { path, packageJson } of manifests) {
    const subject = join(path, 'package.json');
    const engines = getEnginesNode(packageJson);
    if (engines !== undefined) {
      findings.push(...checkEngines(subject, engines, schedule, date, dropped));
      const minVersion = semver.validRange(engines) === null ? undefined : semver.minVersion(engines)?.version;
      if (minVersion !== undefined) minVersions.set(path, minVersion);
    }
    const typesNode = getDependencyRange(packageJson, '@types/node');
    if (typesNode !== undefined) findings.push(...checkTypesNode(subject, typesNode, supported));
  }
  return { findings, minVersions };
}

/**
 * Checks the TypeScript configurations of a workspace against its
 * environment, following project references. Only settings ahead of the
 * environment are reported; the shared presets report settings that could be
 * raised. Solution files that only reference other configurations are not
 * compared themselves, and configurations with `node` in `types` are compared
 * with Node.js, such as the configuration for `vite.config.ts`.
 *
 * @param manifest - The workspace manifest.
 * @param platform - The environment of the workspace.
 * @param getTargets - Returns the expected settings of an environment.
 * @param libExceptions - Libs that workspaces may provide beyond their environment.
 * @returns The findings.
 */
async function checkWorkspaceTargets(
  manifest: Manifest,
  platform: Platform,
  getTargets: (platform: Platform) => PlatformTargets,
  libExceptions: LibException[],
): Promise<Finding[]> {
  const { path, absolutePath } = manifest;
  const allowedLibs = await expandEsLibs(
    libExceptions.filter(exception => exception.workspace === path).flatMap(exception => exception.libs),
  );
  const existing = await Promise.all(
    TSCONFIG_FILES.map(async file => {
      const filePath = join(absolutePath, file);
      return (await readOptional(filePath)) === undefined ? undefined : filePath;
    }),
  );
  const pending = existing.filter(file => file !== undefined);
  const visited = new Set<string>();
  const findings: Finding[] = [];
  while (pending.length > 0) {
    const file = pending.shift() as string;
    if (visited.has(file)) continue;
    visited.add(file);
    const tsconfig = await readTsconfig(file);
    pending.push(...tsconfig.references);
    if (tsconfig.solution) continue;
    const configPlatform = platform === 'browser' && tsconfig.types.includes('node') ? 'node' : platform;
    const subject = join(path, relative(absolutePath, file));
    findings.push(
      ...compareTargets(subject, getTargets(configPlatform), tsconfig.targets, { reportBehind: false, allowedLibs }),
    );
  }
  return findings;
}

/**
 * Checks that the mapping covers the ECMAScript sub-libs and versions that the
 * installed TypeScript knows, and that the data knows the keys of the mapping.
 *
 * @param esLibs - The ECMAScript sub-libs that TypeScript knows.
 * @param compatData - The compatibility checks.
 * @returns The findings.
 */
function checkMapping(esLibs: string[], compatData: CompatData): Finding[] {
  const unmapped = getUnmapped(esLibs, getTypeScriptTargets());
  const missing = [...unmapped.libs, ...unmapped.targets.map(year => `target ${formatTarget(year)}`)];
  const unknown = getUnknownKeys(compatData);
  const findings: Finding[] = [];
  if (missing.length > 0) {
    findings.push({
      check: 'mapping',
      subject: '@simbo/platform-check',
      change: 'update',
      message: `The mapping does not cover what TypeScript knows: ${missing.join(', ')}`,
    });
  }
  if (unknown.length > 0) {
    findings.push({
      check: 'mapping',
      subject: '@simbo/platform-check',
      change: 'update',
      message: `The data has no support information for these keys of the mapping, which count as unsupported: ${unknown.join(', ')}`,
    });
  }
  return findings;
}

/**
 * Checks the configuration for entries that no longer apply: dropped release
 * lines that are no longer maintained and lib exceptions for unknown
 * workspaces.
 *
 * @param droppedNodeLines - The dropped release lines.
 * @param support - The maintained release lines.
 * @param libExceptions - The lib exceptions.
 * @param manifests - The manifests.
 * @returns The findings.
 */
function checkConfiguration(
  droppedNodeLines: DroppedNodeLine[],
  support: NodeSupport,
  libExceptions: LibException[],
  manifests: Manifest[],
): Finding[] {
  const paths = new Set(manifests.map(manifest => manifest.path));
  return [
    ...droppedNodeLines
      .filter(({ major }) => !support.maintained.includes(major))
      .map(({ major }): Finding => ({
        check: 'config',
        subject: 'droppedNodeLines',
        change: 'remove',
        message: `Node.js ${major} is no longer maintained; remove it from droppedNodeLines`,
      })),
    ...libExceptions
      .filter(({ workspace }) => !paths.has(workspace))
      .map(({ workspace }): Finding => ({
        check: 'config',
        subject: 'libExceptions',
        change: 'update',
        message: `libExceptions names ${workspace}, which is no workspace path`,
      })),
  ];
}

/**
 * Creates a cached lookup of the expected settings per environment and
 * Node.js version.
 *
 * @param compatData - The compatibility checks.
 * @param esLibs - The ECMAScript sub-libs that TypeScript knows.
 * @returns The lookup function.
 */
function createExpectedTargets(
  compatData: CompatData,
  esLibs: string[],
): (platform: Platform, nodeVersion: string | undefined) => PlatformTargets {
  const cache = new Map<string, PlatformTargets>();
  return (platform, nodeVersion) => {
    const key = `${platform}@${nodeVersion ?? ''}`;
    let targets = cache.get(key);
    if (!targets) {
      targets = getExpectedTargets(platform, nodeVersion, compatData, esLibs);
      cache.set(key, targets);
    }
    return targets;
  };
}

/**
 * Reads the root manifest and, in a monorepo, the manifests of all workspaces,
 * private ones included.
 *
 * @param root - The repository root.
 * @param isMonorepo - Whether the root is a monorepo root.
 * @returns The manifests.
 */
async function readManifests(root: string, isMonorepo: boolean): Promise<Manifest[]> {
  const paths = isMonorepo ? await getWorkspacePaths({ workingDir: root }) : [];
  const manifests = await Promise.all(
    ['.', ...paths.filter(path => path !== '.' && path !== '')].map(async path => {
      const absolutePath = join(root, path);
      const content = await readOptional(join(absolutePath, 'package.json'));
      return content === undefined
        ? undefined
        : { path, absolutePath, packageJson: JSON.parse(content) as Record<string, unknown> };
    }),
  );
  return manifests.filter(manifest => manifest !== undefined);
}

/**
 * Derives the environment of a package from its manifest: `engines.node`
 * alone is `node`, `browserslist` alone is `browser`, both are `universal`.
 *
 * @param packageJson - The manifest.
 * @returns The environment, or `undefined` if the manifest declares neither.
 */
export function getPlatform(packageJson: Record<string, unknown>): Platform | undefined {
  const node = getEnginesNode(packageJson) !== undefined;
  const browser = packageJson.browserslist !== undefined;
  if (node && browser) return 'universal';
  return node ? 'node' : browser ? 'browser' : undefined;
}

/**
 * Reads `engines.node` of a manifest.
 *
 * @param packageJson - The manifest.
 * @returns The range, or `undefined`.
 */
function getEnginesNode(packageJson: Record<string, unknown>): string | undefined {
  const { engines } = packageJson;
  const range = typeof engines === 'object' && engines !== null ? (engines as Record<string, unknown>).node : undefined;
  return typeof range === 'string' ? range : undefined;
}

/**
 * Reads the range of a dependency from the dependencies or development
 * dependencies of a manifest.
 *
 * @param packageJson - The manifest.
 * @param name - The dependency name.
 * @returns The range, or `undefined`.
 */
function getDependencyRange(packageJson: Record<string, unknown>, name: string): string | undefined {
  for (const field of ['dependencies', 'devDependencies']) {
    const dependencies = packageJson[field];
    const range =
      typeof dependencies === 'object' && dependencies !== null
        ? (dependencies as Record<string, unknown>)[name]
        : undefined;
    if (typeof range === 'string') return range;
  }
  return undefined;
}

/**
 * Reads a file if it exists.
 *
 * @param path - The file path.
 * @returns The content, or `undefined` if the file does not exist.
 * @throws {Error} If the file exists but cannot be read.
 */
async function readOptional(path: string): Promise<string | undefined> {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}
