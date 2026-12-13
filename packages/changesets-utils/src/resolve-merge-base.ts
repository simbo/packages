import { findMergeBase } from '@simbo/git-repository';

import type { GitEnv } from './internal.types.js';
import { toChangesetsError } from './to-changesets-error.js';

/**
 * Finds the merge base of `HEAD` and a ref with `findMergeBase()` of
 * `@simbo/git-repository`.
 *
 * Changesets passes the ref to `git merge-base` and reports only that it
 * failed. `findMergeBase()` tells a shallow clone without the merge base apart
 * from an unknown ref, and the resolved commit keeps a ref from being read as
 * an option by the Git calls of Changesets. Its reasons become the errors of
 * this package.
 *
 * @param rootDir - A directory inside the repository.
 * @param ref - The Git ref.
 * @param env - The environment of the Git commands, merged over `process.env`.
 * @returns The full SHA of the merge base.
 * @throws {MissingHistoryError} if the clone is shallow and the ref or the merge base is missing.
 * @throws {Error} if the ref or `HEAD` is unknown, or they have no history in common.
 * @throws {GitRepositoryError} if Git cannot open a repository from `rootDir`.
 * @throws {GitError} if Git cannot run.
 */
export async function resolveMergeBase(rootDir: string, ref: string, env?: GitEnv): Promise<string> {
  try {
    return await findMergeBase(ref, { cwd: rootDir, env });
  } catch (error) {
    throw toChangesetsError(error, ref, 'merge-base');
  }
}
