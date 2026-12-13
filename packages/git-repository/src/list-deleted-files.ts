import { Buffer } from 'node:buffer';
import { cwd } from 'node:process';

import { toRepositoryError } from './git-failure.js';
import { gitWithLiteralPaths, splitNul, toPathspecs } from './git-paths.js';
import type { DeletedFile, DeletedPathsOptions } from './git-repository.types.js';
import type { RawDeletedFile } from './internal.types.js';
import { LOG_DELETED } from './list-deleted-paths.js';
import { resolveRevisionArguments } from './resolve-revision-arguments.js';

/**
 * The options of `git log` that list the files each commit deleted with their blobs, separated by NUL.
 *
 * `--raw --no-abbrev` lists each deletion as `:<old mode> <new mode> <old object> <new object> D` followed by the
 * path, with full object names.
 */
const LOG_DELETED_FILES = [...LOG_DELETED, '--raw', '--no-abbrev'];

/**
 * The mode of a submodule, whose object is a commit, not a blob.
 */
const SUBMODULE_MODE = ':160000';

/**
 * The index of the old object in the fields of a raw diff entry.
 */
const OLD_OBJECT_FIELD = 2;

/**
 * Lists the versions of files that a commit of a selection deleted: the commits reachable from the included
 * revisions, but not from the excluded revisions and, with `excludeRemoteBranches`, not from the remote-tracking
 * branches.
 *
 * Selects the deletions as `listDeletedPaths()` does and returns each path with the blob it had before the deletion,
 * from `git log --raw`. A path that was deleted several times with different contents comes back once per blob, so
 * that a file can be compared with all of its deleted versions, for example with `hashFiles()`. Deleted
 * submodules are left out. The limits of `listDeletedPaths()` apply, including those of shallow clones.
 *
 * @param options - The directory of the repository, the commit selection and the paths.
 * @returns A promise that resolves to the deleted files, each pair of path and blob once, sorted by the bytes of their
 * paths, as Git sorts paths, and then by their blobs.
 * @throws {TypeError} if the selection includes no revision.
 * @throws {GitRepositoryError} With the reason `unknown-ref` if a revision does not exist or does not point to a
 * commit, `missing-history` if that happens in a shallow clone, or `no-repository` if the directory is missing or Git
 * cannot open a repository from it.
 * @throws {GitError} if Git fails otherwise, for example for a path outside the repository, cannot be started or is
 * terminated.
 */
export async function listDeletedFiles(options: DeletedPathsOptions): Promise<DeletedFile[]> {
  const { cwd: directory = cwd(), env } = options;
  const revisionArguments = await resolveRevisionArguments(options, { cwd: directory, env });
  const pathspecs = toPathspecs(options);
  if (pathspecs.length === 0) return [];
  let output: Buffer;
  try {
    output = await gitWithLiteralPaths([...LOG_DELETED_FILES, ...revisionArguments, '--', ...pathspecs], {
      cwd: directory,
      env,
    });
  } catch (error) {
    throw await toRepositoryError(error, directory, env);
  }
  const files = parseRawEntries(splitNul(output)).toSorted(
    (a, b) => Buffer.compare(a.path, b.path) || compareObjects(a.object, b.object),
  );
  return files
    .filter(
      (file, index) =>
        index === 0 || !file.path.equals(files[index - 1].path) || file.object !== files[index - 1].object,
    )
    .map(({ path, object }) => ({ path: path.toString('utf8'), object }));
}

/**
 * Parses the entries of `git log --raw -z`, in which each entry of a deletion is followed by its path.
 *
 * @param entries - The NUL-separated entries.
 * @returns The deleted files with their paths as raw bytes, without submodules.
 */
function parseRawEntries(entries: Buffer[]): RawDeletedFile[] {
  const files: RawDeletedFile[] = [];
  for (let index = 0; index + 1 < entries.length; index += 2) {
    const fields = entries[index].toString('utf8').split(' ');
    if (fields[0] !== SUBMODULE_MODE) {
      files.push({ path: entries[index + 1], object: fields[OLD_OBJECT_FIELD] });
    }
  }
  return files;
}

/**
 * Compares two object names by their characters, which are hexadecimal digits.
 *
 * @param a - The first object name.
 * @param b - The second object name.
 * @returns A negative number if `a` comes first, a positive one if `b` comes first, or `0` if they are equal.
 */
function compareObjects(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}
