import { GitRepositoryError, resolveCommit } from '@simbo/git-repository';

/**
 * Resolves a ref to its commit with `resolveCommit()` of
 * `@simbo/git-repository`, so that the SHA is safe to pass on to Git and is
 * never read as an option.
 *
 * @param rootDir - A directory inside the repository.
 * @param ref - The Git ref.
 * @returns The full SHA of the commit.
 * @throws {Error} if the ref is unknown, also in a shallow clone that may lack it.
 * @throws {GitRepositoryError} if Git cannot open a repository from `rootDir`.
 * @throws {GitError} if Git cannot run.
 */
export async function resolveRef(rootDir: string, ref: string): Promise<string> {
  try {
    return await resolveCommit(ref, { cwd: rootDir });
  } catch (error) {
    if (error instanceof GitRepositoryError && (error.reason === 'unknown-ref' || error.reason === 'missing-history')) {
      // The message names the ref and whether the clone is shallow.
      throw new Error(error.message, { cause: error });
    }
    throw error;
  }
}
