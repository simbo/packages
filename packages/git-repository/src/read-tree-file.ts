import type { Buffer } from 'node:buffer';
import { posix } from 'node:path';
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
  const { cwd: directory = cwd(), env } = options;
  const commit = await resolveCommit(ref, { cwd: directory, env });
  try {
    const [prefix, output] = await Promise.all([
      gitBuffer(['rev-parse', '--show-prefix'], { cwd: directory, env }),
      gitWithLiteralPaths(['ls-tree', '--full-name', '-z', commit, '--', path], { cwd: directory, env }),
    ]);
    // `--show-prefix` prints the directory relative to the root with a trailing `/`, or nothing at the root.
    const object = findBlob(output, posix.normalize(`${prefix.toString('utf8').replace(/\n$/u, '')}${path}`));
    return object === undefined
      ? undefined
      : new TextDecoder().decode(await gitBuffer(['cat-file', BLOB, object], { cwd: directory, env }));
  } catch (error) {
    throw await toRepositoryError(error, directory, env);
  }
}

/**
 * Finds the blob of a path in the output of `git ls-tree --full-name -z`.
 *
 * @param output - The output of `git ls-tree --full-name -z` for the path.
 * @param path - The normalized path relative to the root of the repository.
 * @returns The object name of the blob, or `undefined` if the output has no file with the path.
 */
function findBlob(output: Buffer, path: string): string | undefined {
  // Each entry is `<mode> <type> <object>\t<path>`; with `-z`, the path is not quoted. A path with a trailing `/`
  // lists the entries of a directory, so only an entry with the path itself counts.
  for (const bytes of splitNul(output)) {
    const entry = bytes.toString('utf8');
    const separator = entry.indexOf('\t');
    const [, type, object] = entry.slice(0, separator).split(' ', ENTRY_FIELDS);
    if (type === BLOB && entry.slice(separator + 1) === path) return object;
  }
  return undefined;
}
