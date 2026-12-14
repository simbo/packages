import type { TemporaryWorktreeErrorReason } from './git-temporary-worktree.types.js';

/**
 * An error thrown when the temporary worktree cannot be created.
 *
 * For a failed checkout, the failed Git command is the `cause`, a `GitError`
 * of `@simbo/git-exec`. Errors of the callback are never wrapped, so this
 * error always comes from creating the worktree.
 */
export class TemporaryWorktreeError extends Error {
  public override readonly name = 'TemporaryWorktreeError';

  /**
   * Why the worktree cannot be created.
   */
  public readonly reason: TemporaryWorktreeErrorReason;

  /**
   * The full SHA of the commit to check out.
   */
  public readonly commit: string;

  /**
   * Creates an error for a worktree that cannot be created.
   *
   * @param message - The error message.
   * @param reason - Why the worktree cannot be created.
   * @param commit - The full SHA of the commit.
   * @param cause - The error of the Git command, if any.
   */
  public constructor(message: string, reason: TemporaryWorktreeErrorReason, commit: string, cause: unknown) {
    super(message, { cause });
    this.reason = reason;
    this.commit = commit;
  }
}
