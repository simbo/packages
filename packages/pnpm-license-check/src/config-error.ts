import type { ConfigErrorDetails } from './pnpm-license-check.types.js';

/**
 * An error thrown when a configuration file cannot be loaded.
 */
export class ConfigError extends Error {
  public override readonly name = 'ConfigError';

  /**
   * The path of the configuration file relative to the working directory.
   */
  public readonly path: string;

  /**
   * Creates an error for a configuration file.
   *
   * @param message - The error message, including the path.
   * @param details - The path and the cause.
   */
  public constructor(message: string, details: ConfigErrorDetails) {
    super(message, details.cause === undefined ? undefined : { cause: details.cause });
    this.path = details.path;
  }
}
