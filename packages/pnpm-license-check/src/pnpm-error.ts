import type { PnpmErrorDetails } from './pnpm-license-check.types.js';

/**
 * An error thrown when a pnpm command fails or its output is unexpected.
 */
export class PnpmError extends Error {
  /**
   * The pnpm arguments.
   */
  public readonly args: readonly string[];

  /**
   * The exit code, or `undefined` if pnpm did not exit on its own or the
   * command succeeded.
   */
  public readonly exitCode: number | undefined;

  /**
   * The trimmed standard error output.
   */
  public readonly stderr: string;

  /**
   * Creates an error for a failed pnpm command.
   *
   * @param message - The error message.
   * @param details - The details of the failed command.
   */
  public constructor(message: string, details: PnpmErrorDetails) {
    super(message, { cause: details.cause });
    this.name = 'PnpmError';
    this.args = details.args;
    this.exitCode = details.exitCode;
    this.stderr = details.stderr ?? '';
  }
}
