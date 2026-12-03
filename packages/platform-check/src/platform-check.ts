import { access, readFile } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve } from 'node:path';

import { getWorkspacePaths } from '@simbo/monorepo-utils';
import semver from 'semver';

import { compareTargets } from './compare-targets.js';
import { loadCompatData } from './compat-data.js';
import {
  checkDataPackage,
  describeCheckDataPackages,
  describeDataPackage,
  fetchRegistryPackage,
  findBrowserslistDataPackages,
  readOwnManifest,
} from './data-packages.js';
import { findPackageDirectory, resolveDataDependencies } from './dependencies.js';
import { getExpectedTargets, getUnknownKeys, getUnmapped } from './expected-targets.js';
import type { DependencyContext, Manifest, TypeScriptLibs } from './internal.types.js';
import { checkEngines, checkNvmrc, checkTypesNode, getNvmrcLine } from './node-checks.js';
import { fetchNodeSchedule, getNodeSupport, toIsoDate } from './node-schedule.js';
import { DEFAULT_PRESETS, validateOptions } from './options-schema.js';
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
  PresetOption,
  RegistryPackage,
} from './platform-check.types.js';
import { resolveRoot } from './resolve-root.js';
import { formatTarget, loadTypeScriptLibs } from './typescript-libs.js';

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
 * @throws {MissingDependencyError} If TypeScript or a data package cannot be found.
 * @throws {UnsupportedDependencyError} If the repository provides an unsupported version of them.
 * @throws {Error} If there is no package, data cannot be fetched, or a configuration cannot be read.
 */
export async function platformCheck(options: Options = {}): Promise<PlatformCheckResult> {
  const {
    workingDir,
    date,
    nvmrc,
    droppedNodeLines,
    presets,
    workspaces,
    libExceptions,
    maxDataAge,
    fetch,
    dependencies,
  } = validateOptions(options);
  // Compared by value, as configurations such as from `loadConfig` carry the defaults.
  const defaultPresets = isDefaultPresets(presets);

  const repositoryRoot = await resolveRoot({ workingDir });
  if (repositoryRoot === undefined) throw new Error(`No package.json found in ${workingDir} or above`);
  const root = repositoryRoot.path;
  const context: DependencyContext = dependencies === 'repository' ? { source: 'repository', root } : { source: 'own' };
  const manifests = await readManifests(root, repositoryRoot.monorepo);

  const dataDependencies = resolveDataDependencies(context);
  const [schedule, compatData, typescript, data] = await Promise.all([
    fetchNodeSchedule(fetch),
    dataDependencies.then(async resolved => loadCompatData(date, resolved)),
    loadTypeScriptLibs(context),
    dataDependencies.then(async resolved => {
      const dependent =
        context.source === 'repository'
          ? manifests.find(manifest => manifest.path === '.')?.packageJson
          : await readOwnManifest();
      return readDataPackages(manifests, fetch, describeCheckDataPackages(resolved, dependent));
    }),
  ]);
  const esLibs = await typescript.getEsLibs();
  const support = getNodeSupport(schedule, date);
  const dropped = droppedNodeLines.map(line => line.major).filter(major => support.maintained.includes(major));

  // Node.js versions
  const node = checkNodeVersions(manifests, schedule, date, support, dropped);
  const findings = [...node.findings];
  if (nvmrc !== false) {
    const content = await readOptional(join(root, nvmrc));
    if (content !== undefined) {
      findings.push(...checkNvmrc(nvmrc, content, support, getNvmrcLine(schedule, date, support, dropped)));
    }
  }
  const lowestVersion = [...node.minVersions.values()].toSorted(semver.compare).at(0);

  // TypeScript settings
  const getExpected = createExpectedTargets(compatData, esLibs);
  const expected: PlatformCheckResult['expected'] = {};
  const skippedPresets: PresetOption[] = [];
  const presetFindings = await Promise.all(
    presets.map(async preset => {
      const { config, platform } = preset;
      const targets = getExpected(platform, lowestVersion);
      expected[platform] = targets;
      const configured = await readPresetTargets(typescript, config, root, manifests);
      if (configured !== undefined) return compareTargets(config, targets, configured, { reportBehind: true });
      if (!defaultPresets) {
        throw new Error(`Cannot find the TypeScript configuration ${config} from the repository root or a workspace`);
      }
      skippedPresets.push(preset);
      return [];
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
        return checkWorkspaceTargets(typescript, manifest, platform, getTargets, libExceptions);
      }),
    );
    findings.push(...workspaceFindings.flat());
  }

  findings.push(
    ...checkMapping(esLibs, typescript.getTargets(), compatData),
    ...checkConfiguration(droppedNodeLines, support, libExceptions, manifests),
    ...data.flatMap(entry => checkDataPackage(entry, date, maxDataAge)),
  );

  return {
    date: toIsoDate(date),
    node: { ...support, dropped, lowestVersion },
    typescript: { version: typescript.version, path: typescript.path, esLibs },
    expected,
    skippedPresets: presets.filter(preset => skippedPresets.includes(preset)),
    data,
    findings,
  };
}

/**
 * Checks whether presets are the default presets.
 *
 * @param presets - The validated presets.
 * @returns Whether they equal {@link DEFAULT_PRESETS}.
 */
function isDefaultPresets(presets: PresetOption[]): boolean {
  return (
    presets.length === DEFAULT_PRESETS.length &&
    presets.every(
      ({ config, platform }, index) =>
        config === DEFAULT_PRESETS[index]?.config && platform === DEFAULT_PRESETS[index].platform,
    )
  );
}

/**
 * Checks whether a configuration is a path rather than a package specifier,
 * as `extends` distinguishes them.
 *
 * @param config - A path or a package specifier.
 * @returns Whether it is a path.
 */
function isConfigPath(config: string): boolean {
  return config.startsWith('.') || isAbsolute(config);
}

/**
 * Checks whether a directory resolves a TypeScript configuration as
 * `extends` does: a path with or without `.json`, or the package of a package
 * specifier. A package that lacks the configuration still fails when it is
 * read.
 *
 * @param config - A path or a package specifier.
 * @param base - An absolute directory.
 * @returns Whether the configuration exists.
 */
async function hasConfig(config: string, base: string): Promise<boolean> {
  if (isConfigPath(config)) {
    const file = resolve(base, config);
    const results = await Promise.allSettled([access(file), access(`${file}.json`)]);
    return results.some(result => result.status === 'fulfilled');
  }
  const segments = config.split('/');
  const name = segments.slice(0, config.startsWith('@') ? 2 : 1).join('/');
  return (await findPackageDirectory(name, base)) !== undefined;
}

/**
 * Reads the effective settings of a preset. A package specifier resolves
 * from the repository root, else from the first workspace that resolves it,
 * such as when only the workspaces depend on the package.
 *
 * @param typescript - Reads the configurations.
 * @param config - A path relative to the repository root or a package specifier.
 * @param root - The repository root.
 * @param manifests - The manifests.
 * @returns The effective settings, or `undefined` if nothing resolves the preset.
 * @throws {Error} If the preset cannot be read.
 */
async function readPresetTargets(
  typescript: TypeScriptLibs,
  config: string,
  root: string,
  manifests: Manifest[],
): Promise<PlatformTargets | undefined> {
  const bases = isConfigPath(config)
    ? [root]
    : [root, ...manifests.filter(manifest => manifest.path !== '.').map(manifest => manifest.absolutePath)];
  for (const base of bases) {
    if (await hasConfig(config, base)) return typescript.readConfiguredTargets(config, base);
  }
  return undefined;
}

/**
 * Finds the installed data packages and looks up their registry data, once
 * per package name.
 *
 * @param manifests - The manifests, whose directories resolve `browserslist`.
 * @param fetchFn - The function to fetch the registry data with.
 * @param checkDataPackages - The data packages that the check loads.
 * @returns The version information of the data packages.
 */
async function readDataPackages(
  manifests: Manifest[],
  fetchFn: FetchFn,
  checkDataPackages: InstalledPackage[],
): Promise<DataPackage[]> {
  const installed: InstalledPackage[] = [
    ...checkDataPackages,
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
 * @param typescript - Reads the configurations.
 * @param manifest - The workspace manifest.
 * @param platform - The environment of the workspace.
 * @param getTargets - Returns the expected settings of an environment.
 * @param libExceptions - Libs that workspaces may provide beyond their environment.
 * @returns The findings.
 */
async function checkWorkspaceTargets(
  typescript: TypeScriptLibs,
  manifest: Manifest,
  platform: Platform,
  getTargets: (platform: Platform) => PlatformTargets,
  libExceptions: LibException[],
): Promise<Finding[]> {
  const { path, absolutePath } = manifest;
  const allowedLibs = await typescript.expandEsLibs(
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
    const tsconfig = await typescript.readTsconfig(file);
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
 * @param targets - The ECMAScript versions that TypeScript accepts as `target`.
 * @param compatData - The compatibility checks.
 * @returns The findings.
 */
function checkMapping(esLibs: string[], targets: number[], compatData: CompatData): Finding[] {
  const unmapped = getUnmapped(esLibs, targets);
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
