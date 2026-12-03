import type typescript from 'typescript';

import type { Platform, PlatformTargets, PresetOption } from './platform-check.types.js';

/**
 * A lib file of TypeScript.
 */
export interface LibFile {
  /**
   * The libs that the file references.
   */
  references: string[];

  /**
   * Whether the file declares anything itself, unlike libs that only
   * reference others, such as `es2024`.
   */
  declares: boolean;
}

/**
 * A `package.json` of the repository.
 */
export interface Manifest {
  /**
   * The directory relative to the repository root, `.` for the root.
   */
  path: string;

  /**
   * The absolute directory.
   */
  absolutePath: string;

  /**
   * The parsed manifest.
   */
  packageJson: Record<string, unknown>;
}

/**
 * A TypeScript configuration file of a workspace.
 */
export interface TsconfigFile {
  /**
   * The effective settings.
   */
  targets: PlatformTargets;

  /**
   * The absolute paths of the referenced configuration files.
   */
  references: string[];

  /**
   * The effective `types`.
   */
  types: string[];

  /**
   * Whether the file only references other configurations, with an empty
   * `files` list and no `include`.
   */
  solution: boolean;
}

/**
 * The TypeScript compiler API.
 */
export type TypeScript = typeof typescript;

/**
 * Where to load the dependencies from: the packages of this library, or
 * those that the repository root resolves.
 */
export type DependencyContext = { source: 'own' } | { source: 'repository'; root: string };

/**
 * A resolved dependency.
 */
export interface ResolvedDependency {
  /**
   * The package name.
   */
  name: string;

  /**
   * The installed version.
   */
  version: string;

  /**
   * The absolute path of the entry point.
   */
  entry: string;

  /**
   * The absolute directory of the package.
   */
  directory: string;
}

/**
 * The resolved data packages that the check loads.
 */
export interface DataDependencies {
  /**
   * The `web-features` package, if a browser environment is checked.
   */
  webFeatures?: ResolvedDependency;

  /**
   * The `@mdn/browser-compat-data` package.
   */
  browserCompatData: ResolvedDependency;
}

/**
 * The functions that read libs and configurations with a TypeScript
 * instance.
 */
export interface TypeScriptLibs {
  /**
   * The TypeScript version.
   */
  version: string;

  /**
   * The absolute directory of the TypeScript package.
   */
  path: string;

  /**
   * Expands libs into the ECMAScript sub-libs they contain, in lowercase and
   * sorted.
   */
  expandEsLibs: (names: string[]) => Promise<string[]>;

  /**
   * Lists the ECMAScript sub-libs that TypeScript knows, without `esnext`.
   */
  getEsLibs: () => Promise<string[]>;

  /**
   * Lists the ECMAScript versions that TypeScript accepts as `target`, from
   * ES2015 on, as years.
   */
  getTargets: () => number[];

  /**
   * Reads the effective settings of a configuration, following `extends`.
   */
  readConfiguredTargets: (config: string, basePath: string) => Promise<PlatformTargets>;

  /**
   * Reads a configuration file with its settings and project references.
   */
  readTsconfig: (path: string) => Promise<TsconfigFile>;
}

/**
 * A preset that resolves, with the directory that resolves it.
 */
export interface CheckedPreset {
  /**
   * The preset.
   */
  preset: PresetOption;

  /**
   * The directory that resolves the preset.
   */
  base: string;
}

/**
 * A workspace with an environment to check.
 */
export interface CheckedWorkspace {
  /**
   * The workspace manifest.
   */
  manifest: Manifest;

  /**
   * The environment of the workspace.
   */
  platform: Platform;
}

/**
 * The environments that the check compares TypeScript settings with.
 */
export interface Environments {
  /**
   * The presets that resolve.
   */
  presets: CheckedPreset[];

  /**
   * The default presets that nothing resolves.
   */
  skippedPresets: PresetOption[];

  /**
   * The workspaces with an environment, if workspaces are checked.
   */
  workspaces: CheckedWorkspace[];

  /**
   * All environments of the presets and workspaces.
   */
  platforms: Set<Platform>;
}
