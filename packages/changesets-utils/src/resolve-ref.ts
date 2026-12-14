import { resolveCommit } from '@simbo/git-repository';

import { toChangesetsError } from './to-changesets-error.js';

/**
 * Resolves a ref to its commit with `resolveCommit()` of
 * `@simbo/git-repository`, so that the SHA is safe to pass on to Git and is
 * never read as an option.
 *
 * @param rootDir - A directory inside the repository.
 * @param ref - The Git ref.
 * @returns The full SHA of the commit.
 * @throws {MissingHistoryError} if the clone is shallow and the ref is missing.
 * @throws {Error} if the ref is unknown.
 * @throws {GitRepositoryError} if Git cannot open a repository from `rootDir`.
 * @throws {GitError} if Git cannot run.
 */
export async function resolveRef(rootDir: string, ref: string): Promise<string> {
  try {
    return await resolveCommit(ref, { cwd: rootDir });
  } catch (error) {
    throw toChangesetsError(error, ref, 'commit');
  }
}
