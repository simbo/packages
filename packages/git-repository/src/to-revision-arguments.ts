import { GIT_REFS_REMOTES_PREFIX, isValidRefName } from '@simbo/git-refs';

import type { CommitSelection, RemoteBranch } from './git-repository.types.js';

/**
 * Asserts that a commit selection includes at least one revision.
 *
 * @param selection - The commit selection.
 * @throws {TypeError} if the selection includes no revision.
 */
export function assertCommitSelection(selection: CommitSelection): void {
  if (selection.include.length === 0) {
    throw new TypeError('A commit selection must include at least one revision.');
  }
}

/**
 * Returns the names of the remote-tracking branches that a commit selection excepts from `excludeRemoteBranches`.
 *
 * @param selection - The commit selection.
 * @returns The branch names, empty unless `excludeRemoteBranches` is `{ except }`.
 */
export function getExceptedBranches(selection: CommitSelection): readonly string[] {
  const { excludeRemoteBranches = false } = selection;
  return typeof excludeRemoteBranches === 'object' ? excludeRemoteBranches.except : [];
}

/**
 * Asserts that a remote-tracking branch has a valid ref that matches its remote and name, so that neither can widen
 * an `--exclude` pattern, for example with `*`.
 *
 * @param branch - The remote-tracking branch.
 * @throws {TypeError} if the ref is no valid ref name or does not match the remote and name.
 */
function assertRemoteBranch(branch: RemoteBranch): void {
  if (!isValidRefName(branch.ref) || branch.ref !== `${GIT_REFS_REMOTES_PREFIX}${branch.remote}/${branch.name}`) {
    throw new TypeError(`Invalid remote-tracking branch "${branch.ref}".`);
  }
}

/**
 * Builds the revision arguments of a commit selection for Git commands that walk the history, such as
 * `git rev-list` or `git log`.
 *
 * The arguments end with `--end-of-options`, followed by the included revisions and the excluded revisions with a
 * leading `^`, so that Git never reads a revision as an option: `--end-of-options <include>... ^<exclude>...`. With
 * `excludeRemoteBranches: true`, the pseudo-options `--not --remotes --not` come first. With `except`, they also
 * exclude `<remote>/HEAD` of every remote and the excepted branches from `--remotes`:
 * `--not --exclude=<remote>/HEAD... --exclude=<remote>/<branch>... --remotes --not`.
 *
 * All patterns are exact, since a glob pattern in `--exclude` matches across `/`: a pattern for all branches named
 * `main` would also match `origin/feature/main`. They are built from `remoteBranches`, so pass all remote-tracking
 * branches, as `listRemoteBranches()` returns them without `remote`; they are only used for `except`. The revisions
 * are passed on as given; resolve untrusted ones with `resolveCommit()` first, so that range syntax such as `a..b`
 * is rejected.
 *
 * @param selection - The commit selection.
 * @param remoteBranches - The remote-tracking branches of the repository.
 * @returns The arguments to append to the Git command.
 * @throws {TypeError} if the selection includes no revision, or with `except` if a remote-tracking branch has an
 * invalid ref or one that does not match its remote and name.
 */
export function toRevisionArguments(selection: CommitSelection, remoteBranches: readonly RemoteBranch[]): string[] {
  assertCommitSelection(selection);
  const { include, exclude = [], excludeRemoteBranches = false } = selection;
  const except = getExceptedBranches(selection);
  // `<remote>/HEAD` points to a branch of its remote, so it only matters if that branch is excepted.
  const usedBranches = except.length === 0 ? [] : remoteBranches;
  for (const branch of usedBranches) assertRemoteBranch(branch);
  const remotes = [...new Set(usedBranches.map(branch => branch.remote))];
  const remoteArguments =
    excludeRemoteBranches === false
      ? []
      : [
          '--not',
          ...remotes.map(remote => `--exclude=${remote}/HEAD`),
          ...usedBranches
            .filter(branch => except.includes(branch.name))
            .map(branch => `--exclude=${branch.remote}/${branch.name}`),
          '--remotes',
          '--not',
        ];
  return [...remoteArguments, '--end-of-options', ...include, ...exclude.map(revision => `^${revision}`)];
}
