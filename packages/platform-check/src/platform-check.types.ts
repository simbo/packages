/**
 * An environment that code runs in.
 *
 * - `node`: Node.js only
 * - `browser`: browsers only
 * - `universal`: Node.js and browsers alike
 */
export type Platform = 'node' | 'browser' | 'universal';

/**
 * The TypeScript settings that follow from the supported environments.
 */
export interface PlatformTargets {
  /**
   * The ECMAScript sub-libs of TypeScript, in lowercase and sorted, such as
   * `es2024.promise`.
   */
  libs: string[];

  /**
   * The ECMAScript version of `target` as a year, such as `2024`.
   * `ESNext` is `Infinity`.
   */
  target: number;

  /**
   * Whether `resolveJsonModule` is enabled.
   */
  resolveJsonModule: boolean;
}

/**
 * Checks whether features are available in the supported environments.
 */
export interface CompatData {
  /**
   * Whether browser-compat-data has Node.js support data for a feature and,
   * if loaded, web-features has a Baseline status for it.
   *
   * @param key - The browser-compat-data key, such as `javascript.builtins.Array.at`.
   * @returns `true` if the loaded data knows the feature.
   */
  isKnown: (key: string) => boolean;

  /**
   * Whether a feature is Baseline Widely Available on the date of the check:
   * 30 months after it became Baseline Newly Available. Unknown features are
   * not.
   *
   * @param key - The browser-compat-data key, such as `javascript.builtins.Array.at`.
   * @returns `true` if the feature is widely available.
   * @throws {Error} If web-features is not loaded.
   */
  isWidelyAvailable: (key: string) => boolean;

  /**
   * Whether a Node.js version supports a feature without flags.
   *
   * @param key - The browser-compat-data key, such as `javascript.builtins.Array.at`.
   * @param version - The Node.js version, such as `24.15.0`.
   * @returns `true` if the version supports the feature; `false` for unknown features.
   */
  isSupportedByNode: (key: string, version: string) => boolean;
}

/**
 * The `features` of `web-features`, reduced to what the checks read.
 */
export type WebFeatures = Record<string, { kind: string; status?: { by_compat_key?: Record<string, BaselineStatus> } }>;

/**
 * The Baseline status of a feature in web-features. Dates are `YYYY-MM-DD`,
 * possibly prefixed with `≤` for ranges.
 */
export interface BaselineStatus {
  /**
   * The Baseline status at the release of the data.
   */
  baseline: boolean | string;

  /**
   * When the feature became Baseline Newly Available.
   */
  baseline_low_date?: string;

  /**
   * When the feature became Baseline Widely Available.
   */
  baseline_high_date?: string;
}

/**
 * The release schedule of Node.js, as published in `schedule.json` of the
 * `nodejs/Release` repository, keyed by release line such as `v24`.
 */
export type NodeSchedule = Record<string, NodeScheduleEntry>;

/**
 * The dates of a Node.js release line, as `YYYY-MM-DD`.
 */
export interface NodeScheduleEntry {
  /**
   * The first release.
   */
  start: string;

  /**
   * The start of the Active LTS phase, if the line becomes LTS.
   */
  lts?: string;

  /**
   * The start of the Maintenance phase.
   */
  maintenance?: string;

  /**
   * The end of life.
   */
  end: string;

  /**
   * The LTS codename.
   */
  codename?: string;
}

/**
 * The Node.js release lines that Node.js maintains on a date.
 */
export interface NodeSupport {
  /**
   * The major versions of the maintained release lines, ascending.
   */
  maintained: number[];

  /**
   * The major version of the Active LTS release line, if there is one.
   */
  activeLts: number | undefined;
}

/**
 * The kind of a finding.
 */
export type FindingCheck =
  'engines' | 'types-node' | 'nvmrc' | 'lib' | 'target' | 'resolve-json-module' | 'mapping' | 'config' | 'data';

/**
 * The change that resolves a finding.
 *
 * - `raise`: a setting can be raised, usually a minor change
 * - `lower`: a setting must be lowered, usually a breaking change
 * - `add`: a Node.js release line must be added to `engines`
 * - `remove`: a Node.js release line must be removed from `engines`, a breaking change
 * - `update`: a value or a dependency must be updated
 */
export type FindingChange = 'raise' | 'lower' | 'add' | 'remove' | 'update';

/**
 * Options for comparing TypeScript settings.
 */
export interface CompareTargetsOptions {
  /**
   * Whether to report settings that could be raised, not only settings that
   * must be lowered.
   */
  reportBehind: boolean;

  /**
   * Sub-libs that may be provided beyond the expected ones, in lowercase.
   */
  allowedLibs?: string[];
}

/**
 * A setting that does not match the supported environments.
 */
export interface Finding {
  /**
   * The kind of the finding.
   */
  check: FindingCheck;

  /**
   * What the finding is about, such as a file path relative to the
   * repository root, a preset or a package name.
   */
  subject: string;

  /**
   * A description of the finding.
   */
  message: string;

  /**
   * The change that resolves the finding.
   */
  change: FindingChange;
}

/**
 * An installed data package and the range that its dependent requires.
 */
export interface InstalledPackage {
  /**
   * The package name.
   */
  name: string;

  /**
   * The installed version.
   */
  version: string;

  /**
   * The range that the dependent requires.
   */
  range: string;

  /**
   * The package that depends on it, such as `@simbo/platform-check` or
   * `browserslist`.
   */
  dependent: string;
}

/**
 * The registry data of a package that the checks read.
 */
export interface RegistryPackage {
  /**
   * The published versions.
   */
  versions: string[];

  /**
   * The publish dates by version, as ISO date strings.
   */
  time: Partial<Record<string, string>>;

  /**
   * The version of the `latest` dist-tag.
   */
  latest: string | undefined;
}

/**
 * The version information of an installed data package.
 */
export interface DataPackage {
  /**
   * The package name.
   */
  name: string;

  /**
   * The package that depends on it.
   */
  dependent: string;

  /**
   * The range that the dependent requires.
   */
  range: string;

  /**
   * The installed version.
   */
  installed: string;

  /**
   * When the installed version was published, as an ISO date string; empty
   * if unknown.
   */
  published: string;

  /**
   * The newest version within the range.
   */
  latestInRange: string;

  /**
   * The latest version on the npm registry.
   */
  latest: string;

  /**
   * When the latest version was published, as an ISO date string; empty if
   * unknown.
   */
  latestPublished: string;
}

/**
 * The result of a platform check.
 */
export interface PlatformCheckResult {
  /**
   * The date of the check, as `YYYY-MM-DD`.
   */
  date: string;

  /**
   * The Node.js release lines and the lowest Node.js version that the
   * repository supports.
   */
  node: NodeSupport & {
    /**
     * The maintained release lines that the repository deliberately does not
     * support, from `droppedNodeLines`.
     */
    dropped: number[];

    /**
     * The lowest minimum version of all `engines.node` ranges.
     */
    lowestVersion: string | undefined;
  };

  /**
   * The installed TypeScript that the settings were read with.
   */
  typescript: {
    /**
     * The TypeScript version.
     */
    version: string;

    /**
     * The absolute directory of the TypeScript package that was loaded.
     */
    path: string;

    /**
     * The ECMAScript sub-libs that it knows, in lowercase and sorted.
     */
    esLibs: string[];
  };

  /**
   * The expected TypeScript settings per environment, for the lowest supported
   * Node.js version. It includes the environments of skipped presets, as the
   * settings apply to the workspaces as well.
   */
  expected: Partial<Record<Platform, PlatformTargets>>;

  /**
   * The default presets that were not checked because neither the repository
   * root nor a workspace can resolve them.
   */
  skippedPresets: PresetOption[];

  /**
   * The data packages that the check used.
   */
  data: DataPackage[];

  /**
   * The findings, empty if everything is current.
   */
  findings: Finding[];
}

/**
 * A shared TypeScript configuration to check.
 */
export interface PresetOption {
  /**
   * A path relative to the repository root or a package specifier, as in
   * `extends`, such as `@simbo/tsconfig/node`.
   */
  config: string;

  /**
   * The environment that the configuration is for.
   */
  platform: Platform;
}

/**
 * Libs that a workspace may provide beyond its environment, such as for
 * polyfills.
 */
export interface LibException {
  /**
   * The workspace path relative to the repository root, such as `sites/app`.
   */
  workspace: string;

  /**
   * The TypeScript sub-libs, such as `ES2025.Collection`.
   */
  libs: string[];

  /**
   * Why the workspace may provide the libs.
   */
  reason: string;
}

/**
 * A maintained Node.js release line that a repository deliberately no longer
 * supports, such as shortly before its end of life.
 */
export interface DroppedNodeLine {
  /**
   * The major version, such as `22`.
   */
  major: number;

  /**
   * Why the release line is not supported.
   */
  reason: string;
}

/**
 * A function that fetches a URL, compatible with the global `fetch`.
 */
export type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

/**
 * Options for the platform check.
 */
export interface Options {
  /**
   * A directory inside the repository. The check runs from the monorepo root
   * if there is one, else from this directory.
   *
   * @default process.cwd()
   */
  workingDir?: string;

  /**
   * The date to check against.
   *
   * @default new Date()
   */
  date?: Date;

  /**
   * The path of the `.nvmrc` file relative to the repository root, or `false`
   * to skip the check.
   *
   * @default ".nvmrc"
   */
  nvmrc?: string | false;

  /**
   * Maintained Node.js release lines that the repository deliberately no
   * longer supports. They are neither expected in `engines` nor followed by
   * `@types/node`.
   *
   * @default []
   */
  droppedNodeLines?: DroppedNodeLine[];

  /**
   * The shared TypeScript configurations to check. Package specifiers resolve
   * from the repository root, else from the first workspace that resolves
   * them. Default presets that nothing resolves are skipped and listed in
   * `skippedPresets` of the result; configured presets must resolve.
   *
   * @default the `node`, `browser` and `universal` presets of `@simbo/tsconfig`
   */
  presets?: PresetOption[];

  /**
   * Whether to check the TypeScript configurations of all workspaces against
   * the environment that their `package.json` declares.
   *
   * @default true
   */
  workspaces?: boolean;

  /**
   * Libs that workspaces may provide beyond their environment.
   *
   * @default []
   */
  libExceptions?: LibException[];

  /**
   * The number of days after which an outdated data package is a finding.
   *
   * @default 60
   */
  maxDataAge?: number;

  /**
   * The function to fetch the Node.js release schedule and npm registry data.
   *
   * @default globalThis.fetch
   */
  fetch?: FetchFn;

  /**
   * Where `typescript`, `web-features` and `@mdn/browser-compat-data` come
   * from: `own` loads those of this library, `repository` those that the
   * repository root resolves, such as when the library is bundled.
   *
   * @default "own"
   */
  dependencies?: DependencySource;
}

/**
 * Where the check loads `typescript`, `web-features` and
 * `@mdn/browser-compat-data` from.
 *
 * - `own`: the packages that this library resolves
 * - `repository`: the packages that the repository root resolves
 */
export type DependencySource = 'own' | 'repository';

/**
 * The options that a configuration file may contain: the options of the
 * platform check without the working directory, the date, the fetch function
 * and the dependency source.
 */
export type Config = Omit<Options, 'workingDir' | 'date' | 'fetch' | 'dependencies'>;

/**
 * The parsed and validated configuration with defaults.
 */
export type ValidatedConfig = Required<Config>;

/**
 * Options for loading the configuration.
 */
export interface LoadConfigOptions {
  /**
   * The directory to search for a configuration file, and the base of a
   * relative `file`.
   *
   * @default process.cwd()
   */
  cwd?: string;

  /**
   * The path of a YAML configuration file to load instead of searching for
   * one, relative to `cwd`.
   */
  file?: string;
}

/**
 * A loaded configuration.
 */
export interface LoadedConfig {
  /**
   * The validated configuration, or the defaults without a configuration file.
   */
  config: ValidatedConfig;

  /**
   * The path of the configuration file relative to `cwd`, such as
   * `./platform-check.config.yml`, or `undefined` without a configuration file.
   */
  path: string | undefined;
}

/**
 * Findings with the same check, change and message.
 */
export interface FindingGroup extends Omit<Finding, 'subject'> {
  /**
   * The subjects of the findings, in the order they were found.
   */
  subjects: string[];
}

/**
 * Options for resolving the repository root.
 */
export interface ResolveRootOptions {
  /**
   * A directory inside the repository.
   *
   * @default process.cwd()
   */
  workingDir?: string;
}

/**
 * The root of the repository that the check runs from.
 */
export interface RepositoryRoot {
  /**
   * The absolute directory.
   */
  path: string;

  /**
   * Whether the directory is a monorepo root.
   */
  monorepo: boolean;
}

/**
 * Details of a dependency that the repository does not provide as required.
 */
export interface DependencyErrorDetails {
  /**
   * The package name, such as `typescript`.
   */
  packageName: string;

  /**
   * The range that the check supports, such as `^6`.
   */
  range: string;

  /**
   * The directory that the package was resolved from.
   */
  directory: string;
}

/**
 * Details of a package that the check loads and cannot find.
 */
export interface MissingDependencyErrorDetails extends DependencyErrorDetails {
  /**
   * What the check needs the package for, such as `browser targets`.
   */
  purpose?: string;
}

/**
 * Details of an installed dependency whose version the check does not
 * support.
 */
export interface UnsupportedDependencyErrorDetails extends DependencyErrorDetails {
  /**
   * The installed version.
   */
  version: string;
}
