import { GitRepositoryError } from '@simbo/git-repository';
import { withTemporaryWorktree, type TemporaryWorktree } from '@simbo/git-temporary-worktree';

import { toChangesetsError } from './to-changesets-error.js';

/**
 * Runs a callback against a temporary detached worktree of a ref with
 * `withTemporaryWorktree()` of `@simbo/git-temporary-worktree`, and turns the
 * errors of resolving the ref into the errors of this package.
 *
 * The callback must run its Git commands with `worktree.env`, so that the
 * variables that Git sets for hooks, such as `GIT_INDEX_FILE`, do not point
 * them at the caller's repository.
 *
 * @param cwd - A directory inside the repository.
 * @param ref - The Git ref to check out.
 * @param callback - Receives the temporary worktree.
 * @returns The result of the callback.
 * @throws {MissingHistoryError} if the ref is missing from a shallow clone.
 * @throws {Error} if the ref is unknown or the worktree cannot be created.
 */
export async function withRevision<T>(
  cwd: string,
  ref: string,
  callback: (worktree: TemporaryWorktree) => Promise<T>,
): Promise<T> {
  try {
    return await withTemporaryWorktree(ref, callback, { cwd });
  } catch (error) {
    // Only resolving the ref throws these; the callback maps its own errors.
    if (error instanceof GitRepositoryError) throw toChangesetsError(error, ref, 'commit');
    throw error;
  }
}
