import { GitError } from '@simbo/git-exec';

import { TemporaryWorktreeError } from './temporary-worktree-error.js';

/**
 * Turns a failed `git worktree add` into a `TemporaryWorktreeError` with the
 * reason that Git reports.
 *
 * @param error - The error of the Git command.
 * @param ref - The Git ref.
 * @param commit - The full SHA of the commit.
 * @returns The error to throw; errors of Git that cannot run unchanged.
 */
export function toCheckoutError(error: unknown, ref: string, commit: string): unknown {
  if (!(error instanceof GitError) || error.exitCode === undefined) return error;
  const reason = error.stderr
    .split('\n')
    .map(line => line.trim())
    .findLast(Boolean);
  const message = `Cannot create a temporary worktree of "${ref}"`;
  return new TemporaryWorktreeError(reason ? `${message}: ${reason}` : `${message}.`, 'checkout-failed', commit, error);
}
