# @simbo/git-repository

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
