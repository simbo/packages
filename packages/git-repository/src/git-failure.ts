import { GitError } from '@simbo/git-exec';

import { GitRepositoryError } from './git-repository-error.js';

/**
 * The exit code of Git for a fatal error, such as a directory outside a
 * repository.
 */
const FATAL_EXIT_CODE = 128;

/**
 * Asserts that Git ran and exited with an error code, and rethrows any other
 * error, such as Git that cannot be started or was terminated.
 *
 * @param error - The error of a Git command.
 * @throws {unknown} The error itself if Git did not exit on its own.
 */
export function assertGitExited(error: unknown): asserts error is GitError & { exitCode: number } {
  if (!(error instanceof GitError) || error.exitCode === undefined) {
    throw error;
  }
}

/**
 * Turns the fatal error of a Git command into a `GitRepositoryError` with the
 * reason `no-repository`, and returns other errors unchanged.
 *
 * @param error - The error of a Git command that exited with an error code.
 * @param directory - The directory the command ran in.
 * @returns The error to throw.
 */
export function toRepositoryError(error: GitError, directory: string): Error {
  return error.exitCode === FATAL_EXIT_CODE
    ? new GitRepositoryError(`Git cannot open a repository from "${directory}".`, 'no-repository', error)
    : error;
}
