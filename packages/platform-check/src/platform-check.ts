import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { findMonorepoRoot, getWorkspacePaths } from '@simbo/monorepo-utils';
import semver from 'semver';

import { compareTargets } from './compare-targets.js';
import { loadCompatData } from './compat-data.js';
import {
  checkDataPackage,
  fetchDataPackage,
  findBrowserslistDataPackages,
  findOwnDataPackages,
} from './data-packages.js';
import { getExpectedTargets, getUnmapped } from './expected-targets.js';
import type { Manifest } from './internal.types.js';
import { checkEngines, checkNvmrc, checkTypesNode } from './node-checks.js';
import { fetchNodeSchedule, getNodeSupport, toIsoDate } from './node-schedule.js';
import { validateOptions } from './options-schema.js';
import type {
  CompatData,
  Finding,
  LibException,
  NodeSchedule,
  Options,
  Platform,
  PlatformCheckResult,
  PlatformTargets,
} from './platform-check.types.js';
import {
  expandEsLibs,
  formatTarget,
  getTypeScriptEsLibs,
  getTypeScriptTargets,
  readConfiguredTargets,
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
 * @param options - The options of the check.
 * @returns The result with all findings; empty findings mean everything is current.
 * @throws {ValidationError} If the options are invalid.
 * @throws {Error} If data cannot be fetched or a configuration cannot be read.
 */
export async function platformCheck(options: Options = {}): Promise<PlatformCheckResult> {
  const { workingDir, date, nvmrc, droppedNodeLines, presets, workspaces, libExceptions, maxDataAge, fetch } =
    validateOptions(options);

  const monorepoRoot = await findMonorepoRoot({ workingDir });
  const root = monorepoRoot ?? workingDir;
  const manifests = await readManifests(root, monorepoRoot !== undefined);

  const [schedule, compatData, esLibs, ownData, browserslistData] = await Promise.all([
    fetchNodeSchedule(fetch),
    loadCompatData(),
    getTypeScriptEsLibs(),
    findOwnDataPackages(),
    findBrowserslistDataPackages(manifests.map(manifest => manifest.absolutePath)),
  ]);
  const support = getNodeSupport(schedule, date);
  const dropped = droppedNodeLines.map(line => line.major).filter(major => support.maintained.includes(major));
  const findings: Finding[] = [];

  // Node.js versions
  const node = checkNodeVersions(manifests, schedule, date, dropped);
  findings.push(...node.findings);
  if (nvmrc !== false) {
    const content = await readOptional(join(root, nvmrc));
    if (content !== undefined) findings.push(...checkNvmrc(nvmrc, content, support));
  }
  const lowestVersion = [...node.minVersions.values()].toSorted(semver.compare).at(0);

  // TypeScript settings
  const getExpected = createExpectedTargets(compatData, esLibs);
  const expected: PlatformCheckResult['expected'] = {};
  for (const { config, platform } of presets) {
    const targets = getExpected(platform, lowestVersion);
    expected[platform] = targets;
    const actual = await readConfiguredTargets(config, root);
    findings.push(...compareTargets(config, targets, actual, { reportBehind: true }));
  }
  if (workspaces) {
    for (const manifest of manifests) {
      const platform = getPlatform(manifest.packageJson);
      if (platform === undefined) continue;
      const targets = getExpected(platform, node.minVersions.get(manifest.path));
      findings.push(...(await checkWorkspaceTargets(manifest, targets, libExceptions)));
    }
  }
  findings.push(...checkMapping(esLibs));

  // Data packages
  const data = await Promise.all(
    [...ownData, ...browserslistData].map(async ({ name, version }) => fetchDataPackage(name, version, fetch)),
  );
  for (const entry of data) findings.push(...checkDataPackage(entry, date, maxDataAge));

  return {
    date: toIsoDate(date),
    node: { ...support, dropped, lowestVersion },
    expected,
    data,
    findings,
  };
}

/**
 * Checks `engines.node` and `@types/node` of all manifests and collects the
 * minimum Node.js version of each.
 *
 * @param manifests - The manifests.
 * @param schedule - The Node.js release schedule.
 * @param date - The date to check against.
 * @param dropped - Maintained release lines that are deliberately not supported.
 * @returns The findings and the minimum Node.js versions by manifest path.
 */
function checkNodeVersions(
  manifests: Manifest[],
  schedule: NodeSchedule,
  date: Date,
  dropped: number[],
): { findings: Finding[]; minVersions: Map<string, string> } {
  const support = getNodeSupport(schedule, date);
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
 * environment. Only settings ahead of the environment are reported; the shared
 * presets report settings that could be raised.
 *
 * @param manifest - The workspace manifest.
 * @param targets - The expected settings of its environment.
 * @param libExceptions - Libs that workspaces may provide beyond their environment.
 * @returns The findings.
 */
async function checkWorkspaceTargets(
  manifest: Manifest,
  targets: PlatformTargets,
  libExceptions: LibException[],
): Promise<Finding[]> {
  const { path, absolutePath } = manifest;
  const allowedLibs = await expandEsLibs(
    libExceptions.filter(exception => exception.workspace === path).flatMap(exception => exception.libs),
  );
  const findings: Finding[] = [];
  for (const file of TSCONFIG_FILES) {
    if ((await readOptional(join(absolutePath, file))) === undefined) continue;
    const actual = await readConfiguredTargets(join(absolutePath, file), absolutePath);
    findings.push(...compareTargets(join(path, file), targets, actual, { reportBehind: false, allowedLibs }));
  }
  return findings;
}

/**
 * Checks that the mapping covers the ECMAScript sub-libs and versions that the
 * installed TypeScript knows.
 *
 * @param esLibs - The ECMAScript sub-libs that TypeScript knows.
 * @returns The findings.
 */
function checkMapping(esLibs: string[]): Finding[] {
  const unmapped = getUnmapped(esLibs, getTypeScriptTargets());
  const missing = [...unmapped.libs, ...unmapped.targets.map(year => `target ${formatTarget(year)}`)];
  return missing.length === 0
    ? []
    : [
        {
          check: 'mapping',
          subject: '@simbo/platform-check',
          change: 'update',
          message: `The mapping does not cover what TypeScript knows: ${missing.join(', ')}`,
        },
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
