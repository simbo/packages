import { cwd as processCwd } from 'node:process';

import { listTreeFiles } from '@simbo/git-repository';

import { buildReleasePlan } from './build-release-plan.js';
import { changedChangesetIds } from './changed-changeset-ids.js';
import type { ChangesetsSinceOptions, ChangesetStatus } from './changesets-utils.types.js';
import type { GitEnv } from './internal.types.js';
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
 * covers all changesets, and `allPending` lists the pending changesets of all
 * changesets. Without a valid configuration, or if the changesets fail to plan
 * together, nothing is planned.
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
  return withRevision(cwd, ref, async worktree => {
    const status = await readChangesetStatus(worktree.cwd, since, worktree.env);
    return { ...status, rootDir: worktree.toOriginalPath(status.rootDir) };
  });
}

/**
 * Reads the status of the changesets in a directory.
 *
 * @param cwd - A directory inside the repository.
 * @param since - The Git ref to compare against.
 * @param env - The environment of the Git commands, merged over `process.env`.
 * @returns The status of the changesets.
 */
async function readChangesetStatus(cwd: string, since: string | undefined, env?: GitEnv): Promise<ChangesetStatus> {
  const { packages, config, preState, earlierPreIds, problems } = await loadWorkspace(cwd);
  const rootDir = packages.rootDir;
  const mergeBase = since === undefined ? undefined : await resolveMergeBase(rootDir, since, env);

  const all = await readAllChangesets(rootDir);
  problems.push(...all.problems);

  const changes =
    mergeBase === undefined
      ? undefined
      : { mergeBase, ids: new Set(await changedChangesetIds(rootDir, mergeBase, env)) };
  let files = [
    ...all.changesets.map(changeset => changesetFile(changeset.id)),
    ...all.problems.flatMap(p => p.file ?? []),
  ];
  let existing = new Set<string>();
  if (changes !== undefined) {
    files = files.filter(file => changes.ids.has(file.slice('.changeset/'.length, -'.md'.length)));
    if (files.length > 0) {
      existing = new Set(await listTreeFiles(changes.mergeBase, { cwd: rootDir, paths: ['.changeset'], env }));
    }
  }
  files.sort(compareStrings);
  const added = files.filter(file => !existing.has(file));
  const changed = files.filter(file => existing.has(file));

  if (!config) {
    return { rootDir, files, added, changed, problems, releases: [], releasing: false, pending: [], allPending: [] };
  }

  // In pre mode, Changesets would move the changesets of earlier pre releases of Changesets 2 out of the plan, but
  // still check them.
  const earlierIds = new Set(preState?.mode === 'pre' ? earlierPreIds : []);
  const earlier = all.changesets.filter(changeset => earlierIds.has(changeset.id));
  if (earlier.length > 0) {
    problems.push(...buildReleasePlan(earlier, packages, config, preState).problems.filter(p => p.file !== undefined));
  }

  // The plan of all changesets names every problem and gives allPending.
  const allPlan = buildReleasePlan(
    all.changesets.filter(changeset => !earlierIds.has(changeset.id)),
    packages,
    config,
    preState,
  );
  problems.push(...allPlan.problems);

  // The releases since the merge base need a plan of their own, but only of the plannable changesets.
  let plan = allPlan;
  if (changes !== undefined) {
    const plannable = allPlan.plannable.filter(changeset => changes.ids.has(changeset.id));
    if (plannable.length < allPlan.plannable.length) {
      plan = buildReleasePlan(plannable, packages, config, preState);
      problems.push(...plan.problems);
    }
  }

  return {
    rootDir,
    files,
    added,
    changed,
    problems,
    releases: plan.releases,
    releasing: plan.releases.length > 0,
    pending: plan.pending,
    allPending: allPlan.pending,
  };
}
