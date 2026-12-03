import { git, GitError } from '@simbo/git-exec';
import { GitRepositoryError, isShallowRepository, resolveCommit } from '@simbo/git-repository';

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
  let commit: string;
  try {
    commit = await resolveCommit(ref, { cwd: rootDir });
  } catch (error) {
    throw await toHistoryError(rootDir, ref, error, `Unknown Git ref "${ref}".`);
  }

  try {
    return await git(['merge-base', commit, 'HEAD'], { cwd: rootDir });
  } catch (error) {
    throw await toHistoryError(rootDir, ref, error, `HEAD and "${ref}" have no history in common.`);
  }
}

/**
 * Turns a failed Git command into the error for a missing history.
 *
 * @param rootDir - A directory inside the repository.
 * @param ref - The Git ref.
 * @param error - The error of the Git command.
 * @param message - The message for a complete history.
 * @returns The error to throw.
 */
async function toHistoryError(rootDir: string, ref: string, error: unknown, message: string): Promise<Error> {
  // Only an unknown ref or a Git command that exited with an error code can mean a missing history.
  const missingHistory =
    error instanceof GitRepositoryError
      ? error.reason === 'unknown-ref'
      : error instanceof GitError && error.exitCode !== undefined;
  if (!missingHistory) return error as Error;
  return (await isShallowRepository({ cwd: rootDir }))
    ? new MissingHistoryError(ref)
    : new Error(message, { cause: error });
}
