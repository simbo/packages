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
