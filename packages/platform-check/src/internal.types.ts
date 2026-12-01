import type { PlatformTargets } from './platform-check.types.js';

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
