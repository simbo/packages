# @simbo/git-repository

## 2.0.0

### Major Changes

- 34102ee: Reject a ref missing from a shallow clone with the new reason
  `missing-history` instead of `unknown-ref`.

  - `resolveCommit()` checks whether the clone is shallow when it cannot resolve
    a ref. In a shallow clone it rejects with `missing-history`, in a clone with
    its complete history still with `unknown-ref`.
  - The message names the shallow clone as a possible cause, because Git cannot
    tell a ref outside the fetched history apart from a ref that does not exist.

  Migration: code that checks `reason === 'unknown-ref'` also needs to handle
  `missing-history` for shallow clones, for example in CI checkouts with a fetch
  depth. `GitRepositoryErrorReason` has new members, so exhaustive checks over
  it need the new cases.

### Minor Changes

- 34102ee: Add `findMergeBase()` to find the merge base of a ref and `HEAD`.

  - Both refs are resolved with `resolveCommit()`, so a ref that starts with a
    dash is never read as an option; the option `head` replaces `HEAD`.
  - Refs without history in common reject with the new reason `no-merge-base`,
    or with `missing-history` in a shallow clone.

## 1.0.1

### Patch Changes

- ef863df: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

## 1.0.0

### Major Changes

- e79c771: Add package `@simbo/git-repository` to query a Git repository with
  Git itself, including linked worktrees and submodules. It takes over
  `@simbo/find-git-repository-root` and `@simbo/is-git-repository-root` with the
  same behavior.

  - `findGitRepositoryRoot()` finds the root of the working tree that contains a
    directory, and `isGitRepositoryRoot()` checks whether a directory is such a
    root.
  - `resolveCommit()` resolves a ref to the full SHA of its commit, peels
    annotated tags, and never reads a ref that starts with a dash as an option.
  - `isShallowRepository()` checks whether a clone has an incomplete history.
  - `getRemoteUrl()` reads the URL of a remote, by default `origin`.
  - Throws a `GitRepositoryError` with a `reason` (`no-repository`,
    `unknown-ref`, `missing-remote`) where the caller can act on the error, and
    the `GitError` of `@simbo/git-exec` otherwise.
