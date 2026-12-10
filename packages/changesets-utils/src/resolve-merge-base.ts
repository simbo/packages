import { findMergeBase, GitRepositoryError } from '@simbo/git-repository';

import { MissingHistoryError } from './errors.js';

/**
 * Finds the merge base of `HEAD` and a ref.
 *
 * Changesets passes the ref to `git merge-base` and reports only that it
 * failed. This check tells a shallow clone without the merge base apart from
 * an unknown ref, and the resolved commit keeps a ref from being read as an
 * option by the Git calls of Changesets.
 *
 * @param rootDir - A directory inside the repository.
 * @param ref - The Git ref.
 * @returns The full SHA of the merge base.
 * @throws {MissingHistoryError} if the clone is shallow and the ref or the merge base is missing.
 * @throws {Error} if the ref is unknown or has no history in common with `HEAD`.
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
        throw new MissingHistoryError(ref);
      }
      case 'unknown-ref': {
        throw new Error(`Unknown Git ref "${ref}".`, { cause: error });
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
