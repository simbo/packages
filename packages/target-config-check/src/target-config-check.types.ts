/**
 * The environment that a package targets: Node.js, browsers, or both.
 */
export type Target = 'node' | 'browser' | 'universal';

/**
 * The rule that a finding violates.
 *
 * - `target`: the manifest declares no target.
 * - `tsconfig`: a TypeScript configuration does not extend the preset of the target.
 * - `eslint`: the ESLint configuration uses configurations of another target, or none.
 * - `vitest`: the Vitest configuration does not use the `node` environment.
 * - `browserslist`: Browserslist is not declared as the shared configuration in the manifest.
 * - `side-effects`: the manifest does not declare `sideEffects` for bundlers.
 */
export type FindingRule = 'target' | 'tsconfig' | 'eslint' | 'vitest' | 'browserslist' | 'side-effects';

/**
 * A configuration that does not match the target of its package.
 */
export interface Finding {
  /**
   * The path of the package relative to the root, `.` for the root itself.
   */
  workspace: string;

  /**
   * The file relative to the package, such as `tsconfig.build.json`.
   */
  file: string;

  /**
   * The rule that the file violates.
   */
  rule: FindingRule;

  /**
   * What is wrong and what is expected.
   */
  message: string;
}

/**
 * A checked package.
 */
export interface WorkspaceResult {
  /**
   * The path of the package relative to the root, `.` for the root itself.
   */
  path: string;

  /**
   * The name of the package, if its manifest has one.
   */
  name?: string;

  /**
   * The target of the package, if its manifest declares one.
   */
  target?: Target;

  /**
   * Whether the package was skipped, because it is private and declares no target.
   */
  skipped: boolean;
}

/**
 * The result of a target configuration check.
 */
export interface TargetConfigCheckResult {
  /**
   * The absolute path of the monorepo root, or of the single package.
   */
  root: string;

  /**
   * The checked packages, sorted by path.
   */
  workspaces: WorkspaceResult[];

  /**
   * The findings; none mean that every package matches its target.
   */
  findings: Finding[];
}

/**
 * The options of the target configuration check.
 */
export interface Options {
  /**
   * A directory inside the monorepo, or the directory of a single package.
   * Defaults to the current working directory.
   */
  workingDir?: string;
}

/**
 * The details of a {@link TargetConfigFileError}.
 */
export interface TargetConfigFileErrorDetails {
  /**
   * The absolute path of the file.
   */
  path: string;

  /**
   * The underlying error, if there is one.
   */
  cause?: unknown;
}
