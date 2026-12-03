---
'@simbo/changesets-utils': patch
---

Resolve refs and detect shallow clones with `@simbo/git-repository`.

- `resolveMergeBase()` uses `resolveCommit()` and `isShallowRepository()`
  instead of its own Git commands.
- Outside a repository, the functions that compare with a ref now reject with
  the `GitRepositoryError` of `@simbo/git-repository` instead of a `GitError`.
