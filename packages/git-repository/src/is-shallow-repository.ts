import { cwd } from 'node:process';

import { git } from '@simbo/git-exec';

import { toRepositoryError } from './git-failure.js';
import type { GitRepositoryOptions } from './git-repository.types.js';

/**
 * Checks if a Git repository is a shallow clone, whose history is incomplete.
 *
 * Runs `git rev-parse --is-shallow-repository`.
 *
 * @param options - The directory of the repository.
 * @returns A promise that resolves to `true` if the repository is shallow, `false` otherwise.
 * @throws {GitRepositoryError} With the reason `no-repository` if the directory is missing or Git cannot
 * open a repository from it.
 * @throws {GitError} if Git fails otherwise, cannot be started or is terminated.
 */
export async function isShallowRepository(options: GitRepositoryOptions = {}): Promise<boolean> {
  const { cwd: directory = cwd(), env } = options;
  try {
    return (await git(['rev-parse', '--is-shallow-repository'], { cwd: directory, env })) === 'true';
  } catch (error) {
    throw await toRepositoryError(error, directory, env);
  }
}
