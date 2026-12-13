import type { Buffer } from 'node:buffer';
import { cwd } from 'node:process';

import { gitBuffer } from '@simbo/git-exec';

import { toRepositoryError } from './git-failure.js';
import { splitNul, toPathspecs } from './git-paths.js';
import type { TreeFilesOptions } from './git-repository.types.js';
import { resolveCommit } from './resolve-commit.js';

/**
 * The object type of files and symbolic links in a tree.
 */
const BLOB = 'blob';

/**
 * The start of a path that `git ls-tree` prints for a file outside the directory.
 */
const PARENT_DIRECTORY = '../';

/**
 * Lists the files at a commit, as they are stored in the commit, not in the working tree.
 *
 * Resolves the ref with `resolveCommit()` and runs `git ls-tree -r` at the commit, limited to `paths`. Symbolic links
 * count as files; submodules do not. Files outside `cwd` are left out, also if a path points there. Paths are decoded
 * as UTF-8, so a path that is no valid UTF-8 comes back with replacement characters.
 *
 * @param ref - The ref, such as a branch, a tag or a SHA.
 * @param options - The directory of the repository and the paths.
 * @returns A promise that resolves to the paths of the files, relative to `cwd` with `/` as separator, sorted by their
 * bytes, as Git sorts paths.
 * @throws {GitRepositoryError} With the reason `unknown-ref` if the ref does not exist or does not point to a commit,
 * `missing-history` if that happens in a shallow clone, or `no-repository` if the directory is missing or Git cannot
 * open a repository from it.
 * @throws {GitError} if Git fails otherwise, for example for a path outside the repository, cannot be started or is
 * terminated.
 */
export async function listTreeFiles(ref: string, options: TreeFilesOptions = {}): Promise<string[]> {
  const { cwd: directory = cwd(), env } = options;
  const commit = await resolveCommit(ref, { cwd: directory, env });
  const pathspecs = toPathspecs(options);
  if (pathspecs.length === 0) return [];
  let output: Buffer;
  try {
    output = await gitBuffer(['ls-tree', '-r', '-z', commit, '--', ...pathspecs], { cwd: directory, env });
  } catch (error) {
    throw await toRepositoryError(error, directory, env);
  }
  // Each entry is `<mode> <type> <object>\t<path>`; with `-z`, the path is not quoted.
  const entries = splitNul(output).map(bytes => {
    const entry = bytes.toString('utf8');
    const separator = entry.indexOf('\t');
    const [, type] = entry.slice(0, separator).split(' ', 2);
    return { type, path: entry.slice(separator + 1) };
  });
  return entries
    .filter(({ type, path }) => type === BLOB && !path.startsWith(PARENT_DIRECTORY))
    .map(({ path }) => path);
}
