import type { Buffer } from 'node:buffer';
import { isAbsolute, posix } from 'node:path';
import { cwd } from 'node:process';

import { gitBuffer } from '@simbo/git-exec';

import { toRepositoryError } from './git-failure.js';
import { gitWithLiteralPaths, splitNul } from './git-paths.js';
import type { GitRepositoryOptions } from './git-repository.types.js';
import { resolveCommit } from './resolve-commit.js';

/**
 * The object type of files and symbolic links in a tree.
 */
const BLOB = 'blob';

/**
 * The fields before the path in an entry of `git ls-tree`: mode, type and object name.
 */
const ENTRY_FIELDS = 3;

/**
 * The name of the parent directory in a path.
 */
const PARENT_DIRECTORY = '..';

/**
 * Reads a file as it is stored at a commit, not in the working tree.
 *
 * Resolves the ref with `resolveCommit()`, finds the path at the commit with `git ls-tree` and reads the file with
 * `git cat-file blob`. The path is relative to `cwd` and matched literally, without wildcards; it is normalized, so
 * `./a.txt`, `docs//a.txt` and `../docs/a.txt` from `docs` work, as does a path in a parent directory of `cwd`, such
 * as `../package.json`, as long as it is inside the repository. A symbolic link is read as the path it points to. The
 * contents are decoded as UTF-8 without a leading byte order mark, as `TextDecoder` does.
 *
 * @param ref - The ref, such as a branch, a tag or a SHA.
 * @param path - The path of the file, relative to `cwd` with `/` as separator, such as `.changeset/pre.json`.
 * @param options - The directory of the repository.
 * @returns A promise that resolves to the contents of the file, or to `undefined` if there is no file at the path at
 * the commit, also if the path is a directory or a submodule there.
 * @throws {TypeError} if the path is absolute.
 * @throws {GitRepositoryError} With the reason `unknown-ref` if the ref does not exist or does not point to a commit,
 * `missing-history` if that happens in a shallow clone, or `no-repository` if the directory is missing or Git cannot
 * open a repository from it.
 * @throws {GitError} if Git fails otherwise, for example for a path outside the repository, cannot be started or is
 * terminated.
 */
export async function readTreeFile(
  ref: string,
  path: string,
  options: GitRepositoryOptions = {},
): Promise<string | undefined> {
  if (isAbsolute(path)) {
    throw new TypeError(`The path "${path}" must be relative to the directory.`);
  }
  const { cwd: directory = cwd(), env } = options;
  const commit = await resolveCommit(ref, { cwd: directory, env });
  const normalized = posix.normalize(path);
  try {
    const output = await gitWithLiteralPaths(['ls-tree', '-z', commit, '--', normalized], { cwd: directory, env });
    const object = isDirectoryPath(normalized) ? undefined : findBlob(output);
    return object === undefined
      ? undefined
      : new TextDecoder().decode(await gitBuffer(['cat-file', BLOB, object], { cwd: directory, env }));
  } catch (error) {
    throw await toRepositoryError(error, directory, env);
  }
}

/**
 * Checks whether a normalized path can only name a directory, such as `.`, `docs/` or `..`, for which `git ls-tree`
 * lists the entries of the directory instead of the directory itself.
 *
 * @param path - The normalized path.
 * @returns Whether the path names a directory.
 */
function isDirectoryPath(path: string): boolean {
  return path === '.' || path.endsWith('/') || posix.basename(path) === PARENT_DIRECTORY;
}

/**
 * Finds the blob in the output of `git ls-tree -z` for a path that names no directory, which lists at most the entry
 * of the path itself.
 *
 * @param output - The output of `git ls-tree -z`.
 * @returns The object name of the blob, or `undefined` if the entry is missing or no file.
 */
function findBlob(output: Buffer): string | undefined {
  // Each entry is `<mode> <type> <object>\t<path>`.
  const entry = splitNul(output).at(0);
  if (entry === undefined) return undefined;
  const text = entry.toString('utf8');
  const [, type, object] = text.slice(0, text.indexOf('\t')).split(' ', ENTRY_FIELDS);
  return type === BLOB ? object : undefined;
}
