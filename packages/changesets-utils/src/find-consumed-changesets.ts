import { cwd as processCwd } from 'node:process';

import { getPackages } from '@manypkg/get-packages';
import { git } from '@simbo/git-exec';

import type { FindConsumedChangesetsOptions } from './changesets-utils.types.js';
import { changesetFile } from './paths.js';
import { resolveRef } from './resolve-ref.js';

/**
 * Finds changeset files that `changeset version` consumed already in the
 * history of any of the refs, so that a merge does not bring them back and
 * release them twice.
 *
 * A file counts as consumed if a commit in the history of a ref deleted it
 * (`git log --diff-filter=D <ref> -- <file>`, following all parents of
 * merges and counting a merge that drops a file of one of its parents), or if
 * `.changeset/pre.json` at a ref lists its Changesets ID in `changesets`, as
 * pre mode keeps consumed changesets. A file that was deleted and then added
 * again under the same name still counts as consumed.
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
 */
export async function findConsumedChangesets(options: FindConsumedChangesetsOptions): Promise<string[]> {
  const { cwd = processCwd(), files, refs } = options;
  const { rootDir } = await getPackages(cwd);
  const resolved = await Promise.all(refs.map(async ref => [await resolveRef(rootDir, ref), ref] as const));
  const commits = new Map(resolved);
  if (files.length === 0 || commits.size === 0) return [];

  const [deleted, ...preModeIds] = await Promise.all([
    deletedFiles(rootDir, [...commits.keys()], files),
    ...[...commits].map(async ([commit, ref]) => preModeChangesetIds(rootDir, commit, ref)),
  ]);
  const consumed = new Set([...deleted, ...preModeIds.flat().map(id => changesetFile(id))]);
  return files.filter(file => consumed.has(file));
}

/**
 * Returns the files that a commit in the history of the commits deleted.
 *
 * `--full-history` keeps a merge that brought a file back from hiding the
 * commit that deleted it, `--diff-merges=separate` compares a merge with
 * each parent, so that a merge that drops a file counts, and `--no-renames`
 * keeps a deletion from counting as a rename.
 *
 * @param rootDir - The root directory.
 * @param commits - The commits whose history counts.
 * @param files - The files relative to the root.
 * @returns The deleted files relative to the root.
 */
async function deletedFiles(rootDir: string, commits: readonly string[], files: readonly string[]): Promise<string[]> {
  const pathspecs = files.map(file => `:(literal)${file}`);
  const args = ['log', '--full-history', '--diff-merges=separate', '--no-renames', '--diff-filter=D', '--name-only'];
  const output = await git([...args, '--relative', '--format=', '-z', ...commits, '--', ...pathspecs], {
    cwd: rootDir,
  });
  return output
    .split('\0')
    .map(file => file.trim())
    .filter(Boolean);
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
  const listed = await git(['ls-tree', '--name-only', commit, '--', '.changeset/pre.json'], { cwd: rootDir });
  if (listed === '') return [];

  const contents = await git(['show', `${commit}:./.changeset/pre.json`], { cwd: rootDir });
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
