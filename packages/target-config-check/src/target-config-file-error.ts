import type { TargetConfigFileErrorDetails } from './target-config-check.types.js';

/**
 * An error thrown when a file that the check needs is missing or cannot be
 * parsed, such as an invalid `package.json` or a TypeScript configuration
 * whose `extends` cannot be resolved.
 */
export class TargetConfigFileError extends Error {
  public override readonly name = 'TargetConfigFileError';

  /**
   * The absolute path of the file.
   */
  public readonly path: string;

  /**
   * Creates an error for a file.
   *
   * @param message - The error message, including the path.
   * @param details - The path and the cause.
   */
  public constructor(message: string, details: TargetConfigFileErrorDetails) {
    super(message, details.cause === undefined ? undefined : { cause: details.cause });
    this.path = details.path;
  }
}
