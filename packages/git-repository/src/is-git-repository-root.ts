import { realpath } from 'node:fs/promises';
import { cwd } from 'node:process';

import { findGitRepositoryRoot } from './find-git-repository-root.js';
import type { GitRepositoryOptions } from './git-repository.types.js';

/**
 * Checks if the given directory is the root of a Git working tree.
 *
 * Finds the root with `findGitRepositoryRoot()` and compares it with the given directory after resolving symbolic
 * links in both paths. The roots of linked worktrees and submodules count as roots; bare repositories, the `.git`
 * directory and directories outside a repository do not.
 *
 * @param options - The directory to check, or options with that directory as `cwd` and the environment variables
 * for Git. Defaults to the current working directory.
 * @returns A promise that resolves to `true` if the directory is the root of a Git working tree, `false` otherwise,
 * also if it does not exist or is not a directory.
 * @throws {GitError} if Git cannot be started or is terminated.
 */
export async function isGitRepositoryRoot(options: string | GitRepositoryOptions = {}): Promise<boolean> {
  const { cwd: workingDir = cwd(), env } = typeof options === 'string' ? { cwd: options } : options;
  const root = await findGitRepositoryRoot({ cwd: workingDir, env });
  if (root === undefined) {
    return false;
  }
  const [rootPath, directoryPath] = await Promise.all([realpath(root), realpath(workingDir)]);
  return rootPath === directoryPath;
}
