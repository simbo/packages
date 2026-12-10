import { findMergeBase, GitRepositoryError } from '@simbo/git-repository';

import { MissingHistoryError } from './errors.js';

/**
 * Finds the merge base of `HEAD` and a ref with `findMergeBase()` of
 * `@simbo/git-repository`.
 *
 * Changesets passes the ref to `git merge-base` and reports only that it
 * failed. `findMergeBase()` tells a shallow clone without the merge base apart
 * from an unknown ref, and the resolved commit keeps a ref from being read as
 * an option by the Git calls of Changesets. This function turns its reasons
 * into the errors of this package.
 *
 * @param rootDir - A directory inside the repository.
 * @param ref - The Git ref.
 * @returns The full SHA of the merge base.
 * @throws {MissingHistoryError} if the clone is shallow and the ref or the merge base is missing.
 * @throws {Error} if the ref or `HEAD` is unknown, or they have no history in common.
 * @throws {GitRepositoryError} if Git cannot open a repository from `rootDir`.
 * @throws {GitError} if Git cannot run.
 */
export async function resolveMergeBase(rootDir: string, ref: string): Promise<string> {
  try {
    return await findMergeBase(ref, { cwd: rootDir });
  } catch (error) {
    if (!(error instanceof GitRepositoryError)) throw error;
    switch (error.reason) {
      case 'missing-history': {
        throw new MissingHistoryError(ref, { cause: error });
      }
      case 'unknown-ref': {
        // The message names the ref that is unknown, which may also be `HEAD`.
        throw new Error(error.message, { cause: error });
      }
      case 'no-merge-base': {
        throw new Error(`HEAD and "${ref}" have no history in common.`, { cause: error });
      }
      default: {
        throw error;
      }
    }
  }
}
