import { cwd } from 'node:process';

import { git } from '@simbo/git-exec';

import { assertGitExited, toRepositoryError } from './git-failure.js';
import type { GitRepositoryOptions } from './git-repository.types.js';

/**
 * Checks if a Git repository is a shallow clone, whose history is incomplete.
 *
 * Runs `git rev-parse --is-shallow-repository`.
 *
 * @param options - The directory of the repository.
 * @returns A promise that resolves to `true` if the repository is shallow, `false` otherwise.
 * @throws {GitRepositoryError} With the reason `no-repository` if Git cannot open a repository from the directory.
 * @throws {GitError} if Git fails otherwise, cannot be started or is terminated.
 */
export async function isShallowRepository(options: GitRepositoryOptions = {}): Promise<boolean> {
  const { cwd: directory = cwd() } = options;
  try {
    return (await git(['rev-parse', '--is-shallow-repository'], { cwd: directory })) === 'true';
  } catch (error) {
    assertGitExited(error);
    throw toRepositoryError(error, directory);
  }
}
