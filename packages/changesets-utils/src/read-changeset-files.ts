import { cwd as processCwd } from 'node:process';

import { readChangesets } from '@changesets/read';
import { getPackages } from '@manypkg/get-packages';

import type { ChangesetFile, ChangesetsSinceOptions } from './changesets-utils.types.js';
import type { GitEnv } from './internal.types.js';
import { changesetFile, compareStrings } from './paths.js';
import { readChangesetsSince } from './read-changesets-since.js';
import { resolveMergeBase } from './resolve-merge-base.js';
import { withRevision } from './with-revision.js';

/**
 * Reads the changeset files with `readChangesets()` of `@changesets/read`,
 * which decides what counts as a changeset: Markdown files in `.changeset/`
 * and `.changeset/pre/`, except dotfiles, `README.md`, `AGENTS.md`,
 * `CLAUDE.md`, and `GEMINI.md`. The files are read from the working tree, or
 * with `ref` from a temporary worktree of that commit.
 *
 * @param options - The options.
 * @returns The changeset files, sorted by ID.
 * @throws {MissingHistoryError} if the merge base with `since` or the commit of `ref` is missing from a shallow clone.
 * @throws {Error} if a changeset is invalid, `.changeset/` is missing, or `since` or `ref` is unknown.
 */
export async function readChangesetFiles(options: ChangesetsSinceOptions = {}): Promise<ChangesetFile[]> {
  const { cwd = processCwd(), since, ref } = options;
  return ref === undefined
    ? readFiles(cwd, since)
    : withRevision(cwd, ref, async worktree => readFiles(worktree.cwd, since, worktree.env));
}

/**
 * Reads the changeset files of a directory.
 *
 * @param cwd - A directory inside the repository.
 * @param since - The Git ref to compare against.
 * @param env - The environment of the Git commands, merged over `process.env`.
 * @returns The changeset files, sorted by ID.
 */
async function readFiles(cwd: string, since: string | undefined, env?: GitEnv): Promise<ChangesetFile[]> {
  const { rootDir } = await getPackages(cwd);
  const changesets =
    since === undefined
      ? await readChangesets(rootDir)
      : await readChangesetsSince(rootDir, await resolveMergeBase(rootDir, since, env), env);
  return changesets
    .map(({ id, summary, releases }) => ({ id, file: changesetFile(id), summary, releases }))
    .toSorted((a, b) => compareStrings(a.id, b.id));
}
