import { cwd } from 'node:process';

import { git } from '@simbo/git-exec';

import { getExitCode, toRepositoryError } from './git-failure.js';
import { GitRepositoryError } from './git-repository-error.js';
import type { RemoteUrlOptions } from './git-repository.types.js';

/**
 * The exit code of `git remote get-url` for a remote that does not exist.
 */
const MISSING_REMOTE_EXIT_CODE = 2;

/**
 * Reads the URL of a Git remote.
 *
 * Runs `git remote get-url -- <remote>`, so that a remote name that starts with a dash is never read as an option.
 * Git applies `url.<base>.insteadOf` rewrites from the Git configuration.
 *
 * @param options - The directory of the repository and the name of the remote.
 * @returns A promise that resolves to the URL of the remote.
 * @throws {GitRepositoryError} With the reason `missing-remote` if the remote does not exist, or `no-repository` if
 * the directory is missing or Git cannot open a repository from it.
 * @throws {GitError} if Git fails otherwise, cannot be started or is terminated.
 */
export async function getRemoteUrl(options: RemoteUrlOptions = {}): Promise<string> {
  const { cwd: directory = cwd(), env, remote = 'origin' } = options;
  try {
    return await git(['remote', 'get-url', '--', remote], { cwd: directory, env });
  } catch (error) {
    if (getExitCode(error) === MISSING_REMOTE_EXIT_CODE) {
      throw new GitRepositoryError(`The Git remote "${remote}" does not exist.`, 'missing-remote', error);
    }
    throw await toRepositoryError(error, directory, env);
  }
}
