import { cwd } from 'node:process';

import { isDirectory } from '@simbo/accessible';
import { git } from '@simbo/git-exec';

import { assertGitExited } from './git-failure.js';
import type { GitRepositoryOptions } from './git-repository.types.js';

/**
 * Finds the root directory of the Git working tree that contains the given directory.
 *
 * Asks Git for the top-level directory with `git rev-parse --show-toplevel`. Inside a linked worktree or a submodule,
 * this is the root of the worktree or submodule. Git resolves symbolic links, so the path is canonical.
 *
 * @param options - The directory from which to find the root, or options with that directory as `cwd` and the
 * environment variables for Git. Defaults to the current working directory.
 * @returns A promise that resolves to the absolute path of the root, or `undefined` if the directory is not inside a
 * working tree, for example outside a repository, in a bare repository or in the `.git` directory, or if it does not
 * exist or is not a directory.
 * @throws {GitError} if Git cannot be started or is terminated.
 */
export async function findGitRepositoryRoot(options: string | GitRepositoryOptions = {}): Promise<string | undefined> {
  const { cwd: workingDir = cwd(), env } = typeof options === 'string' ? { cwd: options } : options;
  if (!(await isDirectory(workingDir))) {
    return undefined;
  }

  try {
    return await git(['rev-parse', '--show-toplevel'], { cwd: workingDir, env });
  } catch (error) {
    assertGitExited(error);
    return undefined;
  }
}
