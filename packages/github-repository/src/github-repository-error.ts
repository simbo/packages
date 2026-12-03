import type { GitHubRepositoryErrorReason } from './github-repository.types.js';

/**
 * An error thrown when a GitHub repository cannot be parsed or determined.
 */
export class GitHubRepositoryError extends Error {
  public override readonly name = 'GitHubRepositoryError';

  /**
   * Why the repository cannot be determined.
   */
  public readonly reason: GitHubRepositoryErrorReason;

  /**
   * The value that was parsed, such as the option, the remote URL or the
   * environment variable, if there is one.
   */
  public readonly value: string | undefined;

  /**
   * Creates an error for a repository.
   *
   * @param message - The error message.
   * @param reason - Why the repository cannot be determined.
   * @param value - The value that was parsed, if there is one.
   * @param cause - The error that caused it, if any.
   */
  public constructor(message: string, reason: GitHubRepositoryErrorReason, value?: string, cause?: unknown) {
    super(message, cause === undefined ? undefined : { cause });
    this.reason = reason;
    this.value = value;
  }
}
