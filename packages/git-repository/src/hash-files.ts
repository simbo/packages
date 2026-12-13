import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { readlink } from 'node:fs/promises';
import { isAbsolute, posix, resolve } from 'node:path';
import { cwd } from 'node:process';

import { getPathType } from '@simbo/accessible';
import { git } from '@simbo/git-exec';

import { toRepositoryError } from './git-failure.js';
import { BLOB, gitWithLiteralPaths, isDirectoryPath, parseTreeEntry, splitNul } from './git-paths.js';
import type { HashFilesOptions } from './git-repository.types.js';
import { resolveCommit } from './resolve-commit.js';

/**
 * The codes of the errors that `readlink` throws for a path that is missing or no symbolic link any more.
 */
const VANISHED_LINK_CODES = new Set(['ENOENT', 'ENOTDIR', 'EINVAL']);

/**
 * Computes the object names of the blobs that Git stores, or would store, for files, without storing them.
 *
 * Without `ref`, it hashes the files of the working tree: regular files with one `git hash-object` for all of them, so
 * that the clean filters and the line ending conversion of their attributes apply, as for `git add`, and symbolic
 * links as Git stores them, as the path they point to. The paths are relative to `cwd` or absolute. A path that
 * stops being a file while Git reads it counts as missing.
 *
 * With `ref`, it resolves the ref with `resolveCommit()` and reads the blobs at that commit with `git ls-tree`. The
 * paths are then relative to `cwd`, matched literally and normalized, as for `readTreeFile()`.
 *
 * The results can be compared with the blobs of `listDeletedFiles()` to tell whether a file has the contents of a
 * deleted version.
 *
 * @param paths - The paths of the files, with `/` as separator, such as `.changeset/brave-cats-dance.md`.
 * @param options - The directory of the repository and the ref to read the files at.
 * @returns A promise that resolves to the object names in the order of `paths`, with `undefined` for a path that is
 * no file or symbolic link, for example because it is missing, a directory or a submodule.
 * @throws {TypeError} if a path is absolute while `ref` is set.
 * @throws {GitRepositoryError} With the reason `unknown-ref` if the ref does not exist or does not point to a commit,
 * `missing-history` if that happens in a shallow clone, or `no-repository` if the directory is missing or Git cannot
 * open a repository from it.
 * @throws {GitError} if Git fails otherwise, for example if a file cannot be read, cannot be started or is terminated.
 * @throws {Error} if the type of a path in the working tree cannot be read, for example without permission.
 */
export async function hashFiles(paths: string[], options: HashFilesOptions = {}): Promise<(string | undefined)[]> {
  const { cwd: directory = cwd(), env, ref } = options;
  if (ref !== undefined) {
    const absolute = paths.find(path => isAbsolute(path));
    if (absolute !== undefined) {
      throw new TypeError(`The path "${absolute}" must be relative to the directory.`);
    }
    return hashTreeFiles(paths, await resolveCommit(ref, { cwd: directory, env }), directory, env);
  }
  try {
    const format = await git(['rev-parse', '--show-object-format'], { cwd: directory, env });
    return await hashWorkingTreeFiles(paths, format, directory, env);
  } catch (error) {
    throw await toRepositoryError(error, directory, env);
  }
}

/**
 * Reads the blobs of files at a commit.
 *
 * @param paths - The paths relative to the directory.
 * @param commit - The commit.
 * @param directory - The directory.
 * @param env - The environment variables of Git.
 * @returns The object names in the order of the paths.
 */
async function hashTreeFiles(
  paths: string[],
  commit: string,
  directory: string,
  env: HashFilesOptions['env'],
): Promise<(string | undefined)[]> {
  const normalized = paths.map(path => posix.normalize(path));
  const pathspecs = normalized.filter(path => !isDirectoryPath(path));
  if (pathspecs.length === 0) return Array.from<string | undefined>({ length: paths.length });
  let prefix: string;
  let output: Buffer;
  try {
    [prefix, output] = await Promise.all([
      git(['rev-parse', '--show-prefix'], { cwd: directory, env }),
      gitWithLiteralPaths(['ls-tree', '-z', '--full-name', commit, '--', ...pathspecs], { cwd: directory, env }),
    ]);
  } catch (error) {
    throw await toRepositoryError(error, directory, env);
  }
  const blobs = new Map<string, string>();
  for (const entry of splitNul(output)) {
    const { type, object, path } = parseTreeEntry(entry);
    if (type === BLOB) blobs.set(path, object);
  }
  // `git ls-tree --full-name` prints the paths relative to the root of the repository.
  return normalized.map(path => (isDirectoryPath(path) ? undefined : blobs.get(posix.join(prefix, path))));
}

/**
 * Hashes files of the working tree, again without the paths that stopped being files if Git cannot read one.
 *
 * @param paths - The paths relative to the directory or absolute.
 * @param format - The object format of the repository, such as `sha1`.
 * @param directory - The directory.
 * @param env - The environment variables of Git.
 * @returns The object names in the order of the paths.
 */
async function hashWorkingTreeFiles(
  paths: string[],
  format: string,
  directory: string,
  env: HashFilesOptions['env'],
): Promise<(string | undefined)[]> {
  const types = await Promise.all(paths.map(async path => getPathType(resolve(directory, path))));
  const files = paths.filter((_, index) => types[index] === 'file');
  let objects: string[] = [];
  try {
    objects =
      files.length === 0 ? [] : (await git(['hash-object', '--', ...files], { cwd: directory, env })).split('\n');
  } catch (error) {
    const current = await Promise.all(files.map(async path => getPathType(resolve(directory, path))));
    if (current.every(type => type === 'file')) throw error;
    return hashWorkingTreeFiles(paths, format, directory, env);
  }
  const fileObjects = new Map(files.map((path, index) => [path, objects[index]]));
  return Promise.all(
    paths.map(async (path, index) => {
      if (types[index] === 'file') return fileObjects.get(path);
      return types[index] === 'symlink' ? hashLink(resolve(directory, path), format) : undefined;
    }),
  );
}

/**
 * Computes the blob of a symbolic link as Git stores it: the path it points to.
 *
 * @param path - The absolute path of the link.
 * @param format - The object format of the repository, `sha1` or `sha256`.
 * @returns The object name, or `undefined` if the path is no symbolic link any more.
 */
async function hashLink(path: string, format: string): Promise<string | undefined> {
  let target: Buffer;
  try {
    target = await readlink(path, { encoding: 'buffer' });
  } catch (error) {
    if (error instanceof Error && 'code' in error && VANISHED_LINK_CODES.has(error.code as string)) return undefined;
    throw error;
  }
  return createHash(format)
    .update(Buffer.concat([Buffer.from(`${BLOB} ${target.length}\0`), target]))
    .digest('hex');
}
