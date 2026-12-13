import type { CommitSelection } from './git-repository.types.js';
import { listRemoteBranches } from './list-remote-branches.js';
import { resolveCommit } from './resolve-commit.js';
import { assertCommitSelection, getExceptedBranches, toRevisionArguments } from './to-revision-arguments.js';

/**
 * Resolves the revisions of a commit selection with `resolveCommit()` and builds the revision arguments of
 * `toRevisionArguments()` from the resolved commits, listing the remote-tracking branches only if `except` needs them.
 *
 * @param selection - The commit selection.
 * @param directory - The directory of the repository.
 * @param env - The environment variables for Git.
 * @returns A promise that resolves to the arguments to append to a Git command that walks the history.
 * @throws {TypeError} if the selection includes no revision.
 * @throws {GitRepositoryError} if a revision cannot be resolved or the remote-tracking branches cannot be listed.
 * @throws {GitError} if Git fails otherwise, cannot be started or is terminated.
 */
export async function resolveRevisionArguments(
  selection: CommitSelection,
  directory: string,
  env?: Record<string, string | undefined>,
): Promise<string[]> {
  assertCommitSelection(selection);
  const { include, exclude = [], excludeRemoteBranches = false } = selection;
  const needsBranches = getExceptedBranches(selection).length > 0;
  const [includeCommits, excludeCommits, remoteBranches] = await Promise.all([
    Promise.all(include.map(async revision => resolveCommit(revision, { cwd: directory, env }))),
    Promise.all(exclude.map(async revision => resolveCommit(revision, { cwd: directory, env }))),
    needsBranches ? listRemoteBranches({ cwd: directory, env }) : [],
  ]);
  return toRevisionArguments(
    { include: includeCommits, exclude: excludeCommits, excludeRemoteBranches },
    remoteBranches,
  );
}
