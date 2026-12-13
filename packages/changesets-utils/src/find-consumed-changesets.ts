import { cwd as processCwd } from 'node:process';

import { getPackages } from '@manypkg/get-packages';
import { hashFiles, listDeletedFiles, readTreeFile, type DeletedFile } from '@simbo/git-repository';

import type { FindConsumedChangesetsOptions } from './changesets-utils.types.js';
import { changesetFile } from './paths.js';
import { resolveRef } from './resolve-ref.js';

/**
 * Finds changeset files that `changeset version` consumed already in the
 * history of any of the refs, so that a merge does not bring them back and
 * release them twice.
 *
 * A file counts as consumed if a commit in the history of a ref deleted a
 * version of it with the same contents as the file in the working tree of
 * `cwd`, or at `ref` if given (`git log --diff-filter=D --raw <ref> --
 * <file>`, following all parents of merges and counting a merge that drops a
 * file of one of its parents), or if `.changeset/pre.json` at a ref lists its
 * Changesets ID in `changesets`, as pre mode keeps consumed changesets. The
 * contents are compared as Git stores them: files of the working tree with
 * `git hash-object` and the filters of their attributes, files at `ref` by
 * their blobs at that commit. A new changeset that
 * reuses the name of a consumed one with other contents does not count; a
 * consumed changeset that was added again with the same contents does. A
 * changeset whose text changed after it was consumed, such as on a stacked
 * branch that holds an older version, does not count either. A file that is
 * missing from the working tree or `ref` only counts through pre mode.
 *
 * `files` must use the format of `ChangesetStatus.files`, such as
 * `.changeset/brave-cats-dance.md`: relative to the root, with `/` as
 * separator and without `./`. Other spellings never match.
 *
 * The check needs the full Git history of the refs. A shallow clone lacks the
 * older commits, so consumed changesets go unnoticed; fetch the full history,
 * for example with `fetch-depth: 0` for `actions/checkout`.
 *
 * @param options - The options.
 * @returns The consumed files of `files`, in their order and format.
 * @throws {MissingHistoryError} if a ref is missing from a shallow clone.
 * @throws {Error} if a ref is unknown, the packages cannot be read, or `.changeset/pre.json` at a ref is invalid.
 * @throws {GitError} if Git cannot hash a file of the working tree, for example because it cannot be read or a filter
 * of its attributes fails.
 */
export async function findConsumedChangesets(options: FindConsumedChangesetsOptions): Promise<string[]> {
  const { cwd = processCwd(), files, refs, ref } = options;
  const { rootDir } = await getPackages(cwd);
  const [filesCommit, ...resolved] = await Promise.all([
    ref === undefined ? undefined : resolveRef(rootDir, ref),
    ...refs.map(async historyRef => [await resolveRef(rootDir, historyRef), historyRef] as const),
  ]);
  const commits = new Map(resolved);
  if (files.length === 0 || commits.size === 0) return [];

  const [deleted, ...preModeIds] = await Promise.all([
    listDeletedFiles({ cwd: rootDir, include: [...commits.keys()], paths: files }),
    ...[...commits].map(async ([commit, historyRef]) => preModeChangesetIds(rootDir, commit, historyRef)),
  ]);
  const consumed = new Set([
    ...(await restoredFiles(rootDir, deleted, filesCommit)),
    ...preModeIds.flat().map(id => changesetFile(id)),
  ]);
  return files.filter(file => consumed.has(file));
}

/**
 * Returns the paths whose file in the working tree or at a commit has the
 * contents of one of their deleted versions.
 *
 * @param rootDir - The root directory.
 * @param deleted - The deleted versions of the files.
 * @param commit - The commit to read the files at, or `undefined` for the working tree.
 * @returns The paths.
 */
async function restoredFiles(rootDir: string, deleted: DeletedFile[], commit: string | undefined): Promise<string[]> {
  const versions = Map.groupBy(deleted, file => file.path);
  const paths = [...versions.keys()];
  if (paths.length === 0) return [];
  const objects = await hashFiles(paths, { cwd: rootDir, ref: commit });
  return paths.filter((path, index) => versions.get(path)?.some(version => version.object === objects[index]));
}

/**
 * Returns the Changesets IDs that `.changeset/pre.json` at a commit lists as
 * consumed in pre mode.
 *
 * @param rootDir - The root directory.
 * @param commit - The commit.
 * @param ref - The ref of the commit, for the error message.
 * @returns The IDs, empty if the commit is not in pre mode.
 * @throws {Error} if `.changeset/pre.json` is invalid.
 */
async function preModeChangesetIds(rootDir: string, commit: string, ref: string): Promise<string[]> {
  const contents = await readTreeFile(commit, '.changeset/pre.json', { cwd: rootDir });
  if (contents === undefined) return [];

  let ids: unknown;
  try {
    ids = (JSON.parse(contents) as { changesets?: unknown }).changesets;
  } catch (error) {
    throw new Error(`Cannot parse .changeset/pre.json at "${ref}".`, { cause: error });
  }
  if (!Array.isArray(ids) || ids.some(id => typeof id !== 'string')) {
    throw new Error(`The "changesets" of .changeset/pre.json at "${ref}" are not a list of IDs.`);
  }
  return ids as string[];
}
