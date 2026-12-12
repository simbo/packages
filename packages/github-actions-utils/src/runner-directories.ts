import { realpath } from 'node:fs/promises';
import { cwd, env } from 'node:process';

import isPathInside from 'is-path-inside';

/**
 * Resolves the directories of the runner that an action may read files from
 * or write files to: the workspace from `GITHUB_WORKSPACE`, or the current
 * working directory if it is not set, and the temporary directory from
 * `RUNNER_TEMP`, if set. Symbolic links are resolved. A directory that does not
 * exist is left out, as it contains no file.
 *
 * @returns The existing directories, with symbolic links resolved.
 */
export async function findRunnerDirectories(): Promise<string[]> {
  const roots = [env.GITHUB_WORKSPACE ?? cwd(), ...(env.RUNNER_TEMP ? [env.RUNNER_TEMP] : [])];
  const resolved = await Promise.allSettled(roots.map(async root => realpath(root)));
  return resolved.filter(result => result.status === 'fulfilled').map(({ value }) => value);
}

/**
 * Checks whether an existing path is inside the workspace or the temporary
 * directory of the runner, with symbolic links resolved, so that a link cannot
 * lead to other files of the runner. The directories themselves are not inside.
 *
 * @param path - The path, absolute or relative to the current working directory.
 * @param directories - The directories, from `findRunnerDirectories()`; found
 * on each call if not given.
 * @returns `true` if the path is inside one of the directories.
 * @throws {Error} if the path cannot be resolved, such as a missing path.
 */
export async function isInRunnerDirectory(path: string, directories?: readonly string[]): Promise<boolean> {
  const [resolved, roots] = await Promise.all([realpath(path), directories ?? findRunnerDirectories()]);
  return roots.some(directory => isPathInside(resolved, directory));
}

/**
 * Asserts that an existing path is inside the workspace or the temporary
 * directory of the runner, with symbolic links resolved, like
 * `isInRunnerDirectory()`.
 *
 * @param path - The path, absolute or relative to the current working directory.
 * @param directories - The directories, from `findRunnerDirectories()`; found
 * on each call if not given.
 * @throws {Error} if the path is outside of the directories or cannot be
 * resolved, such as a missing path.
 */
export async function assertInRunnerDirectory(path: string, directories?: readonly string[]): Promise<void> {
  if (!(await isInRunnerDirectory(path, directories))) {
    throw new Error(`Path is outside of the workspace and the temporary directory of the runner: ${path}`);
  }
}
