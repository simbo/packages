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
 * merges), or if `.changeset/pre.json` at a ref lists its Changesets ID in
 * `changesets`, as pre mode keeps consumed changesets. A file that was
 * deleted and then added again under the same name still counts as consumed.
 *
 * The check needs the full Git history of the refs. A shallow clone lacks the
 * older commits, so consumed changesets go unnoticed; fetch the full history,
 * for example with `fetch-depth: 0` for `actions/checkout`.
 *
 * @param options - The options.
 * @returns The consumed files of `files`, in their order and format.
 * @throws {Error} if a ref is unknown, the packages cannot be read, or `.changeset/pre.json` at a ref is invalid.
 */
export async function findConsumedChangesets(options: FindConsumedChangesetsOptions): Promise<string[]> {
  const { cwd = processCwd(), files, refs } = options;
  const { rootDir } = await getPackages(cwd);
  const commits = new Map<string, string>();
  for (const ref of refs) commits.set(await resolveRef(rootDir, ref), ref);
  if (files.length === 0) return [];

  const consumed = new Set<string>();
  for (const [commit, ref] of commits) {
    const deleted = await deletedFiles(rootDir, commit, files);
    const preModeIds = await preModeChangesetIds(rootDir, commit, ref);
    for (const file of deleted) consumed.add(file);
    for (const id of preModeIds) consumed.add(changesetFile(id));
  }
  return files.filter(file => consumed.has(file));
}

/**
 * Returns the files that a commit in the history of a commit deleted.
 *
 * `--full-history` keeps a merge that brought a file back from hiding the
 * commit that deleted it, and `--no-renames` keeps a deletion from counting
 * as a rename.
 *
 * @param rootDir - The root directory.
 * @param commit - The commit whose history counts.
 * @param files - The files relative to the root.
 * @returns The deleted files relative to the root.
 */
async function deletedFiles(rootDir: string, commit: string, files: readonly string[]): Promise<string[]> {
  const pathspecs = files.map(file => `:(literal)${file}`);
  const args = ['log', '--full-history', '--no-renames', '--diff-filter=D', '--name-only', '--relative', '--format='];
  const output = await git([...args, '-z', commit, '--', ...pathspecs], { cwd: rootDir });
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
