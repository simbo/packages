import { cwd as processCwd } from 'node:process';

import { getChangedChangesetFilesSinceRef } from '@changesets/git';
import { git } from '@simbo/git-exec';

import { buildReleasePlan } from './build-release-plan.js';
import type { ChangesetsSinceOptions, ChangesetStatus } from './changesets-utils.types.js';
import { loadWorkspace } from './load-workspace.js';
import { changesetFile, compareStrings } from './paths.js';
import { readAllChangesets } from './read-all-changesets.js';
import { resolveMergeBase } from './resolve-merge-base.js';
import { withRevision } from './with-revision.js';

/**
 * Reads the changesets, checks them, and assembles their release plan, as
 * `changeset status` does, but collects all problems instead of stopping at
 * the first.
 *
 * With `since`, `files`, `releases`, `releasing`, and `pending` cover only the
 * changesets added or changed since the merge base, as `changeset status
 * --since` does, and `added` and `changed` tell them apart. `problems` always
 * covers all changesets. Without a valid configuration, nothing is planned.
 * The changesets are read from the working tree, or with `ref` from a
 * temporary worktree of that commit. All paths are relative to `rootDir`, the
 * root with `.changeset/` that the Changesets CLI uses.
 *
 * @param options - The options.
 * @returns The status of the changesets.
 * @throws {MissingHistoryError} if the merge base with `since` or the commit of `ref` is missing from a shallow clone.
 * @throws {Error} if the packages or `.changeset/` cannot be read, or `since` or `ref` is unknown.
 */
export async function getChangesetStatus(options: ChangesetsSinceOptions = {}): Promise<ChangesetStatus> {
  const { cwd = processCwd(), since, ref } = options;
  if (ref === undefined) return readChangesetStatus(cwd, since);
  return withRevision(cwd, ref, async (revisionCwd, toOriginalPath) => {
    const status = await readChangesetStatus(revisionCwd, since);
    return { ...status, rootDir: toOriginalPath(status.rootDir) };
  });
}

/**
 * Reads the status of the changesets in a directory.
 *
 * @param cwd - A directory inside the repository.
 * @param since - The Git ref to compare against.
 * @returns The status of the changesets.
 */
async function readChangesetStatus(cwd: string, since: string | undefined): Promise<ChangesetStatus> {
  const { packages, config, preState, problems } = await loadWorkspace(cwd);
  const rootDir = packages.rootDir;
  const mergeBase = since === undefined ? undefined : await resolveMergeBase(rootDir, since);

  const all = await readAllChangesets(rootDir);
  problems.push(...all.problems);

  let changesets = all.changesets;
  let files = [...changesets.map(changeset => changesetFile(changeset.id)), ...all.problems.flatMap(p => p.file ?? [])];
  let existing = new Set<string>();
  if (mergeBase !== undefined) {
    const changedIds = new Set(await changedChangesetIds(rootDir, mergeBase));
    changesets = changesets.filter(changeset => changedIds.has(changeset.id));
    files = files.filter(file => changedIds.has(file.slice('.changeset/'.length, -'.md'.length)));
    if (files.length > 0) existing = await changesetFilesAt(rootDir, mergeBase);
  }
  files.sort(compareStrings);
  const added = files.filter(file => !existing.has(file));
  const changed = files.filter(file => existing.has(file));

  if (!config) return { rootDir, files, added, changed, problems, releases: [], releasing: false, pending: [] };

  const plan = buildReleasePlan(changesets, packages, config, preState);
  problems.push(...plan.problems);
  return {
    rootDir,
    files,
    added,
    changed,
    problems,
    releases: plan.releases,
    releasing: plan.releases.length > 0,
    pending: plan.pending,
  };
}

/**
 * Returns the IDs of the changesets added or changed since a commit, as
 * `@changesets/read` does for `since`.
 *
 * @param rootDir - The root directory.
 * @param mergeBase - The commit to compare against.
 * @returns The Changesets IDs.
 */
async function changedChangesetIds(rootDir: string, mergeBase: string): Promise<string[]> {
  const files = await getChangedChangesetFilesSinceRef({ cwd: rootDir, ref: mergeBase });
  return files.map(file => file.replace(/^.*\.changeset\//, '').replace(/\.md$/, ''));
}

/**
 * Returns the files in `.changeset/` and its subdirectories at a commit.
 *
 * @param rootDir - The root directory.
 * @param commit - The commit.
 * @returns The paths relative to the root, such as `.changeset/brave-cats-dance.md`.
 */
async function changesetFilesAt(rootDir: string, commit: string): Promise<Set<string>> {
  const output = await git(['ls-tree', '-r', '-z', '--name-only', commit, '--', '.changeset/'], { cwd: rootDir });
  return new Set(output.split('\0').filter(Boolean));
}
