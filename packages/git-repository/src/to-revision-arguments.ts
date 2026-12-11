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
 * Builds the revision arguments of a commit selection for Git commands that walk the history, such as
 * `git rev-list` or `git log`.
 *
 * The arguments end with `--end-of-options`, followed by the included revisions and the excluded revisions with a
 * leading `^`, so that Git never reads a revision as an option. Without remote-tracking branches, they are
 * `--end-of-options <include>... ^<exclude>...`. With `excludeRemoteBranches`, the pseudo-options
 * `--not --exclude=*\/HEAD [--exclude=<remote>/<branch>...] --remotes --not` come first.
 *
 * The excepted branches are excluded by exact patterns built from `remoteBranches`, since a pattern such as
 * `*\/main` would also match `origin/feature/main`. Pass all remote-tracking branches, as `listRemoteBranches()`
 * returns them; they are only used for `except`. The revisions are passed on as given; resolve untrusted ones with
 * `resolveCommit()` first, so that range syntax such as `a..b` is rejected.
 *
 * @param selection - The commit selection.
 * @param remoteBranches - The remote-tracking branches of the repository.
 * @returns The arguments to append to the Git command.
 * @throws {TypeError} if the selection includes no revision.
 */
export function toRevisionArguments(selection: CommitSelection, remoteBranches: readonly RemoteBranch[]): string[] {
  assertCommitSelection(selection);
  const { include, exclude = [], excludeRemoteBranches = false } = selection;
  const except = typeof excludeRemoteBranches === 'object' ? excludeRemoteBranches.except : [];
  const remoteArguments =
    excludeRemoteBranches === false
      ? []
      : [
          '--not',
          '--exclude=*/HEAD',
          ...remoteBranches
            .filter(branch => except.includes(branch.name))
            .map(branch => `--exclude=${branch.remote}/${branch.name}`),
          '--remotes',
          '--not',
        ];
  return [...remoteArguments, '--end-of-options', ...include, ...exclude.map(revision => `^${revision}`)];
}
