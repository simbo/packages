# @simbo/git-temporary-worktree

## 1.0.3

### Patch Changes

- Updated dependencies [941018c]
  - @simbo/git-repository@2.5.0

## 1.0.2

### Patch Changes

- Updated dependencies [22f4efd]
- Updated dependencies [22f4efd]
- Updated dependencies [22f4efd]
  - @simbo/git-repository@2.4.0

## 1.0.1

### Patch Changes

- ebee099: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

## 1.0.0

### Major Changes

- f5995b5: Add package `@simbo/git-temporary-worktree` to run code against a
  temporary detached Git worktree of a ref.

  - `withTemporaryWorktree(ref, callback, { cwd })` resolves the ref with
    `resolveCommit()` of `@simbo/git-repository`, checks out its commit into a
    detached worktree in the temporary directory, and returns the result of the
    callback.
  - The callback receives the commit, the root of the worktree, the directory in
    the worktree that matches `cwd`, and `toOriginalPath()`, which maps worktree
    paths back to the working tree of `cwd` with its symbolic links kept.
  - The checkout runs no hooks of the repository, no Git LFS filter and no file
    system monitor, so it needs no network access; LFS files stay pointer files.
  - All Git commands run without the variables that tie Git to the repository of
    the caller, such as `GIT_DIR` and `GIT_INDEX_FILE` in hooks, without
    changing `process.env`; the callback receives the same environment as `env`.
  - The worktree is always removed with `git worktree remove --force`, also if
    the callback throws; other worktree registrations are never pruned.
  - An error of the callback is rethrown unchanged, also if the cleanup fails.
  - A `cwd` inside a `.git` directory or a failed checkout rejects with
    `TemporaryWorktreeError` and its `reason`, an unresolvable ref with the
    `GitRepositoryError` of `resolveCommit()`.
