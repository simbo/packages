/**
 * An error thrown when Git cannot create the temporary worktree.
 *
 * The failed Git command is the `cause`, a `GitError` of `@simbo/git-exec`.
 * Errors of the callback are never wrapped, so this error always means that
 * the checkout failed.
 */
export class TemporaryWorktreeError extends Error {
  public override readonly name = 'TemporaryWorktreeError';

  /**
   * The full SHA of the commit that could not be checked out.
   */
  public readonly commit: string;

  /**
   * Creates an error for a failed checkout.
   *
   * @param message - The error message.
   * @param commit - The full SHA of the commit.
   * @param cause - The error of the Git command.
   */
  public constructor(message: string, commit: string, cause: unknown) {
    super(message, { cause });
    this.commit = commit;
  }
}
