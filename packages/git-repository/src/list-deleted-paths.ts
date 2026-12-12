import { Buffer } from 'node:buffer';
import { cwd } from 'node:process';

import { gitBuffer } from '@simbo/git-exec';

import { toRepositoryError } from './git-failure.js';
import type { DeletedPathsOptions } from './git-repository.types.js';
import { listRemoteBranches } from './list-remote-branches.js';
import { resolveCommit } from './resolve-commit.js';
import { splitNul, toPathspecs } from './to-pathspecs.js';
import { assertCommitSelection, getExceptedBranches, toRevisionArguments } from './to-revision-arguments.js';

/**
 * The options of `git log` that list the paths each commit deleted, relative to the directory, separated by NUL.
 *
 * `--no-follow` overrides `log.follow`, `--full-history` keeps a merge that brought a path back from hiding the commit
 * that deleted it, `--diff-merges=separate` compares a merge with each parent, so that a merge that drops a path of
 * one of its parents counts, and `--no-renames` keeps a deletion from counting as a rename.
 */
const LOG_DELETED_PATHS = [
  'log',
  '--no-follow',
  '--full-history',
  '--diff-merges=separate',
  '--no-renames',
  '--diff-filter=D',
  '--name-only',
  '--relative',
  '--format=',
  '-z',
];

/**
 * Lists the paths that a commit of a selection deleted: the commits reachable from the included revisions, but not
 * from the excluded revisions and, with `excludeRemoteBranches`, not from the remote-tracking branches.
 *
 * Resolves all revisions with `resolveCommit()`, like `countCommits()`, and runs `git log --diff-filter=D` over the
 * selection, limited to `paths`. Merges count with each of their parents, so a merge that drops a path of one parent
 * counts as deleting it, and a merge that brings a path back does not hide the commit that deleted it.
 *
 * A path that was deleted and added again later still counts as deleted. In a shallow clone, the commits that were not
 * fetched and the oldest fetched commits, whose parents are missing, do not count, so their deletions are missed
 * without an error; check with `isShallowRepository()` and fetch the full history if that matters.
 *
 * @param options - The directory of the repository, the commit selection and the paths.
 * @returns A promise that resolves to the deleted paths of files, relative to `cwd` with `/` as separator, each once
 * and sorted by their bytes, as Git sorts paths.
 * @throws {TypeError} if the selection includes no revision.
 * @throws {GitRepositoryError} With the reason `unknown-ref` if a revision does not exist or does not point to a
 * commit, `missing-history` if that happens in a shallow clone, or `no-repository` if the directory is missing or Git
 * cannot open a repository from it.
 * @throws {GitError} if Git fails otherwise, for example for a path outside the repository, cannot be started or is
 * terminated.
 */
export async function listDeletedPaths(options: DeletedPathsOptions): Promise<string[]> {
  assertCommitSelection(options);
  const { cwd: directory = cwd(), include, exclude = [], excludeRemoteBranches = false } = options;
  const needsBranches = getExceptedBranches(options).length > 0;
  const [includeCommits, excludeCommits, remoteBranches] = await Promise.all([
    Promise.all(include.map(async revision => resolveCommit(revision, { cwd: directory }))),
    Promise.all(exclude.map(async revision => resolveCommit(revision, { cwd: directory }))),
    needsBranches ? listRemoteBranches({ cwd: directory }) : [],
  ]);
  const pathspecs = toPathspecs(options);
  if (pathspecs.length === 0) return [];
  const revisionArguments = toRevisionArguments(
    { include: includeCommits, exclude: excludeCommits, excludeRemoteBranches },
    remoteBranches,
  );
  let output: Buffer;
  try {
    output = await gitBuffer([...LOG_DELETED_PATHS, ...revisionArguments, '--', ...pathspecs], { cwd: directory });
  } catch (error) {
    throw await toRepositoryError(error, directory);
  }
  return [...new Set(splitNul(output))].toSorted((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)));
}
