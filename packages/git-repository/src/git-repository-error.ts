import type { GitRepositoryErrorReason } from './git-repository.types.js';

/**
 * An error thrown when a query on a Git repository fails for a reason the
 * caller can act on.
 *
 * The failed Git command, if any, is the `cause`, a `GitError` of
 * `@simbo/git-exec`.
 */
export class GitRepositoryError extends Error {
  public override readonly name = 'GitRepositoryError';

  /**
   * Why the query failed.
   */
  public readonly reason: GitRepositoryErrorReason;

  /**
   * Creates an error for a failed query.
   *
   * @param message - The error message.
   * @param reason - Why the query failed.
   * @param cause - The error of the Git command.
   */
  public constructor(message: string, reason: GitRepositoryErrorReason, cause: unknown) {
    super(message, { cause });
    this.reason = reason;
  }
}
