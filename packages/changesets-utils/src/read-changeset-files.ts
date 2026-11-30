import { cwd as processCwd } from 'node:process';

import { readChangesets } from '@changesets/read';
import { getPackages } from '@manypkg/get-packages';

import type { ChangesetFile, ChangesetsSinceOptions } from './changesets-utils.types.js';
import { changesetFile, compareStrings } from './paths.js';
import { resolveMergeBase } from './resolve-merge-base.js';

/**
 * Reads the changeset files with `readChangesets()` of `@changesets/read`,
 * which decides what counts as a changeset: Markdown files in `.changeset/`
 * and `.changeset/pre/`, except dotfiles, `README.md`, `AGENTS.md`,
 * `CLAUDE.md`, and `GEMINI.md`. The files are read from the working tree.
 *
 * @param options - The options.
 * @returns The changeset files, sorted by ID.
 * @throws {MissingHistoryError} if the merge base with `since` is missing from a shallow clone.
 * @throws {Error} if a changeset is invalid, `.changeset/` is missing, or `since` is unknown.
 */
export async function readChangesetFiles(options: ChangesetsSinceOptions = {}): Promise<ChangesetFile[]> {
  const { cwd = processCwd(), since } = options;
  const { rootDir } = await getPackages(cwd);
  const mergeBase = since === undefined ? undefined : await resolveMergeBase(rootDir, since);
  const changesets = await readChangesets(rootDir, mergeBase);
  return changesets
    .map(({ id, summary, releases }) => ({ id, file: changesetFile(id), summary, releases }))
    .toSorted((a, b) => compareStrings(a.id, b.id));
}
