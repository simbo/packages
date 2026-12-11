import { cwd } from 'node:process';

import { git } from '@simbo/git-exec';

import { toRepositoryError } from './git-failure.js';
import { GitRepositoryError } from './git-repository-error.js';
import type { CountCommitsOptions, RemoteBranch } from './git-repository.types.js';
import { listRemoteBranches } from './list-remote-branches.js';
import { resolveCommit } from './resolve-commit.js';
import { assertCommitSelection, toRevisionArguments } from './to-revision-arguments.js';

/**
 * A full SHA-1 or SHA-256 object name.
 */
const FULL_SHA = /^(?:[\da-f]{40}|[\da-f]{64})$/u;

/**
 * Counts the commits of a selection: the commits reachable from the included revisions, but not from the excluded
 * revisions and, with `excludeRemoteBranches`, not from the remote-tracking branches.
 *
 * Resolves all revisions with `resolveCommit()`, so that a revision that starts with a dash is never read as an option
 * and range syntax such as `a..b` is rejected, and runs `git rev-list --count` with the arguments of
 * `toRevisionArguments()`. In a shallow clone, only the fetched commits are counted.
 *
 * @param options - The directory of the repository and the commit selection.
 * @returns A promise that resolves to the number of commits.
 * @throws {TypeError} if the selection includes no revision.
 * @throws {GitRepositoryError} With the reason `unknown-ref` if a revision does not exist or does not point to a
 * commit, `missing-history` if that happens in a shallow clone, or `no-repository` if the directory is missing or Git
 * cannot open a repository from it.
 * @throws {GitError} if Git fails otherwise, cannot be started or is terminated.
 */
export async function countCommits(options: CountCommitsOptions): Promise<number> {
  assertCommitSelection(options);
  const { cwd: directory = cwd(), include, exclude = [], excludeRemoteBranches = false } = options;
  const needsBranches = typeof excludeRemoteBranches === 'object' && excludeRemoteBranches.except.length > 0;
  const [includeCommits, excludeCommits, remoteBranches] = await Promise.all([
    Promise.all(include.map(async revision => resolveFullSha(revision, directory))),
    Promise.all(exclude.map(async revision => resolveFullSha(revision, directory))),
    needsBranches ? listRemoteBranches({ cwd: directory }) : ([] as RemoteBranch[]),
  ]);
  const revisionArguments = toRevisionArguments(
    { include: includeCommits, exclude: excludeCommits, excludeRemoteBranches },
    remoteBranches,
  );
  try {
    return Number(await git(['rev-list', '--count', ...revisionArguments], { cwd: directory }));
  } catch (error) {
    throw await toRepositoryError(error, directory);
  }
}

/**
 * Resolves a revision to the full SHA of its commit, and rejects what `git rev-parse --verify` accepts beyond a single
 * commit, such as `^HEAD`.
 *
 * @param revision - The revision.
 * @param directory - The directory of the repository.
 * @returns A promise that resolves to the full SHA.
 * @throws {GitRepositoryError} like `resolveCommit()`, and with the reason `unknown-ref` if the revision does not
 * resolve to a single commit.
 */
async function resolveFullSha(revision: string, directory: string): Promise<string> {
  const commit = await resolveCommit(revision, { cwd: directory });
  if (!FULL_SHA.test(commit)) {
    throw new GitRepositoryError(`Cannot resolve the Git ref "${revision}" to a commit.`, 'unknown-ref', undefined);
  }
  return commit;
}
