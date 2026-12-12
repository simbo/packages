---
'@simbo/git-temporary-worktree': major
---

Add package `@simbo/git-temporary-worktree` to run code against a temporary
detached Git worktree of a ref.

- `withTemporaryWorktree(ref, callback, { cwd })` resolves the ref with
  `resolveCommit()` of `@simbo/git-repository`, checks out its commit into a
  detached worktree in the temporary directory, and returns the result of the
  callback.
- The callback receives the commit, the root of the worktree, the directory in
  the worktree that matches `cwd`, and `toOriginalPath()`, which maps worktree
  paths back to the working tree of `cwd` with its symbolic links kept.
- The checkout runs no hooks of the repository and no Git LFS filter, so it
  needs no network access; LFS files stay pointer files.
- The worktree is always removed with `git worktree remove --force`, also if the
  callback throws; other worktree registrations are never pruned.
- An error of the callback is rethrown unchanged; a failed checkout rejects with
  `TemporaryWorktreeError`, and an unresolvable ref with the
  `GitRepositoryError` of `resolveCommit()`.
