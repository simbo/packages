import { cwd as processCwd } from 'node:process';

import { getChangedChangesetFilesSinceRef } from '@changesets/git';

import { buildReleasePlan } from './build-release-plan.js';
import type { ChangesetsSinceOptions, ChangesetStatus } from './changesets-utils.types.js';
import { loadWorkspace } from './load-workspace.js';
import { changesetFile, compareStrings } from './paths.js';
import { readAllChangesets } from './read-all-changesets.js';
import { resolveMergeBase } from './resolve-merge-base.js';

/**
 * Reads the changesets, checks them, and assembles their release plan, as
 * `changeset status` does, but collects all problems instead of stopping at
 * the first.
 *
 * With `since`, `files`, `releases`, `releasing`, and `pending` cover only the
 * changesets added or changed since the merge base, as `changeset status
 * --since` does. `problems` always covers all changesets. Without a valid
 * configuration, nothing is planned. The changesets are read from the working
 * tree. All paths are relative to `rootDir`, the root with `.changeset/` that
 * the Changesets CLI uses.
 *
 * @param options - The options.
 * @returns The status of the changesets.
 * @throws {MissingHistoryError} if the merge base with `since` is missing from a shallow clone.
 * @throws {Error} if the packages or `.changeset/` cannot be read, or `since` is unknown.
 */
export async function getChangesetStatus(options: ChangesetsSinceOptions = {}): Promise<ChangesetStatus> {
  const { cwd = processCwd(), since } = options;
  const { packages, config, preState, problems } = await loadWorkspace(cwd);
  const rootDir = packages.rootDir;
  const mergeBase = since === undefined ? undefined : await resolveMergeBase(rootDir, since);

  const all = await readAllChangesets(rootDir);
  problems.push(...all.problems);

  let changesets = all.changesets;
  let files = [...changesets.map(changeset => changesetFile(changeset.id)), ...all.problems.flatMap(p => p.file ?? [])];
  if (mergeBase !== undefined) {
    const changed = new Set(await changedChangesetIds(rootDir, mergeBase));
    changesets = changesets.filter(changeset => changed.has(changeset.id));
    files = files.filter(file => changed.has(file.slice('.changeset/'.length, -'.md'.length)));
  }
  files.sort(compareStrings);

  if (!config) return { rootDir, files, problems, releases: [], releasing: false, pending: [] };

  const plan = buildReleasePlan(changesets, packages, config, preState);
  problems.push(...plan.problems);
  return {
    rootDir,
    files,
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
