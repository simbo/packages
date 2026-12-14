import { realpath } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { env } from 'node:process';

import isPathInside from 'is-path-inside';

import type { RunnerDirectoryOptions } from './github-actions-utils.types.js';

/**
 * Resolves the directories of the runner that an action may read files from
 * or write files to: the workspace from `GITHUB_WORKSPACE` and the temporary
 * directory from `RUNNER_TEMP`, if set. Symbolic links are resolved. A
 * directory that does not exist is left out, as it contains no file, and a
 * directory that both variables lead to is listed once.
 *
 * @returns The existing directories, with symbolic links resolved.
 * @throws {Error} if `GITHUB_WORKSPACE` is empty or not set.
 */
export async function findRunnerDirectories(): Promise<string[]> {
  if (!env.GITHUB_WORKSPACE) {
    throw new Error('GITHUB_WORKSPACE is not set.');
  }
  const roots = [env.GITHUB_WORKSPACE, ...(env.RUNNER_TEMP ? [env.RUNNER_TEMP] : [])];
  const resolved = await Promise.allSettled(roots.map(async root => realpath(root)));
  return [...new Set(resolved.filter(result => result.status === 'fulfilled').map(({ value }) => value))];
}

/**
 * Resolves an existing path and checks whether it is inside the workspace or
 * the temporary directory of the runner, from `findRunnerDirectories()`.
 *
 * Symbolic links are resolved, so that a link cannot lead to other files of the
 * runner. Use the returned path for all further access, so that the path cannot
 * be replaced by a link after the check. The directories themselves are not
 * inside, unless `allowRoots` is set.
 *
 * @param path - The absolute path.
 * @param options - The options.
 * @param options.allowRoots - Whether the directories themselves count as
 * well; defaults to `false`.
 * @returns The path with symbolic links resolved, or `undefined` if it is
 * outside of the directories.
 * @throws {Error} if the path is relative or cannot be resolved, such as a
 * missing path, or `GITHUB_WORKSPACE` is not set.
 */
export async function resolveInRunnerDirectory(
  path: string,
  { allowRoots = false }: RunnerDirectoryOptions = {},
): Promise<string | undefined> {
  if (!isAbsolute(path)) {
    throw new Error(`Cannot resolve the path "${path}" (expected an absolute path).`);
  }
  const [resolved, directories] = await Promise.all([resolvePath(path), findRunnerDirectories()]);
  const isInside = directories.some(
    directory => isPathInside(resolved, directory) || (allowRoots && resolved === directory),
  );
  return isInside ? resolved : undefined;
}

/**
 * Resolves an existing path and asserts that it is inside the workspace or the
 * temporary directory of the runner, like `resolveInRunnerDirectory()`.
 *
 * @param path - The absolute path.
 * @param options - The options, as for `resolveInRunnerDirectory()`.
 * @param options.allowRoots - Whether the directories themselves count as
 * well; defaults to `false`.
 * @returns The path with symbolic links resolved; use it for all further
 * access.
 * @throws {Error} if the path is outside of the directories, is relative, or
 * cannot be resolved, such as a missing path, or `GITHUB_WORKSPACE` is not set.
 */
export async function assertInRunnerDirectory(path: string, options?: RunnerDirectoryOptions): Promise<string> {
  const resolved = await resolveInRunnerDirectory(path, options);
  if (resolved === undefined) {
    throw new Error(`Path is outside of the workspace and the temporary directory of the runner: ${path}`);
  }
  return resolved;
}

/**
 * Resolves symbolic links of a path.
 *
 * @param path - The path.
 * @returns The path with symbolic links resolved.
 * @throws {Error} if the path cannot be resolved, with the error of `realpath`
 * as its cause.
 */
async function resolvePath(path: string): Promise<string> {
  try {
    return await realpath(path);
  } catch (error) {
    throw new Error(`Cannot resolve the path "${path}".`, { cause: error });
  }
}
