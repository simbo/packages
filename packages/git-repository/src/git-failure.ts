import { isDirectory } from '@simbo/accessible';
import { GitError, gitSucceeds } from '@simbo/git-exec';

import { GitRepositoryError } from './git-repository-error.js';
import type { GitEnvironmentOptions } from './git-repository.types.js';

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
  if (getExitCode(error) === undefined) {
    throw error;
  }
}

/**
 * Returns the exit code of a failed Git command.
 *
 * @param error - The error of a Git command.
 * @returns The exit code, or `undefined` if the error is no `GitError` or Git did not exit on its own.
 */
export function getExitCode(error: unknown): number | undefined {
  return error instanceof GitError ? error.exitCode : undefined;
}

/**
 * Turns the error of a Git command into a `GitRepositoryError` with the reason
 * `no-repository` if the directory is missing or Git cannot open a repository
 * from it, and returns other errors unchanged.
 *
 * A fatal error alone does not tell a missing repository apart from other
 * fatal errors, such as a ref beyond the end of the reflog, so a second Git
 * command checks the repository.
 *
 * @param error - The error of a Git command.
 * @param directory - The directory the command ran in.
 * @param env - The environment variables the command ran with.
 * @returns The error to throw.
 * @throws {GitError} if Git cannot be started for the check.
 */
export async function toRepositoryError(
  error: unknown,
  directory: string,
  env?: GitEnvironmentOptions['env'],
): Promise<unknown> {
  const exitCode = getExitCode(error);
  const noRepository =
    exitCode === undefined
      ? !(await isDirectory(directory))
      : exitCode === FATAL_EXIT_CODE && !(await gitSucceeds(['rev-parse', '--git-dir'], { cwd: directory, env }));
  return noRepository
    ? new GitRepositoryError(`Git cannot open a repository from "${directory}".`, 'no-repository', error)
    : error;
}
