import { git, GitError } from '@simbo/git-exec';

import { MissingHistoryError } from './errors.js';

/**
 * The suffix that resolves a ref to the commit it points to.
 */
const PEEL_TO_COMMIT = '^{commit}';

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
 * @throws {GitError} if Git cannot run.
 */
export async function resolveMergeBase(rootDir: string, ref: string): Promise<string> {
  let commit: string;
  try {
    commit = await git(['rev-parse', '--verify', '--quiet', '--end-of-options', `${ref}${PEEL_TO_COMMIT}`], {
      cwd: rootDir,
    });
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
  // Git exited with an error code; an error without one means that Git did not run.
  if (!(error instanceof GitError) || error.exitCode === undefined) return error as Error;
  const shallow = await git(['rev-parse', '--is-shallow-repository'], { cwd: rootDir });
  return shallow === 'true' ? new MissingHistoryError(ref) : new Error(message, { cause: error });
}
