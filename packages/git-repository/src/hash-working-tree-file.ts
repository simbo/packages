import { resolve } from 'node:path';
import { cwd } from 'node:process';

import { getPathType } from '@simbo/accessible';
import { git } from '@simbo/git-exec';

import { toRepositoryError } from './git-failure.js';
import type { GitRepositoryOptions } from './git-repository.types.js';

/**
 * Computes the object name that Git would give a file of the working tree as blob, without storing it.
 *
 * Checks the repository with `git rev-parse --git-dir` and runs `git hash-object` on the file, so that the clean
 * filters and the line ending conversion of its attributes apply, as for `git add`. The result can be compared with the
 * blobs of `listDeletedFiles()` to tell whether a file has the contents of a deleted version.
 *
 * @param path - The path of the file, relative to `cwd` or absolute, such as `.changeset/brave-cats-dance.md`.
 * @param options - The directory of the repository.
 * @returns A promise that resolves to the object name, or to `undefined` if the path is no regular file, for example
 * because it is missing, a directory or a symbolic link.
 * @throws {GitRepositoryError} With the reason `no-repository` if the directory is missing or Git cannot open a
 * repository from it.
 * @throws {GitError} if Git fails otherwise, for example if the file cannot be read, cannot be started or is
 * terminated.
 * @throws {Error} if the type of the path cannot be read, for example without permission.
 */
export async function hashWorkingTreeFile(
  path: string,
  options: GitRepositoryOptions = {},
): Promise<string | undefined> {
  const { cwd: directory = cwd(), env } = options;
  try {
    await git(['rev-parse', '--git-dir'], { cwd: directory, env });
    const type = await getPathType(resolve(directory, path));
    return type === 'file' ? await git(['hash-object', '--', path], { cwd: directory, env }) : undefined;
  } catch (error) {
    throw await toRepositoryError(error, directory, env);
  }
}
