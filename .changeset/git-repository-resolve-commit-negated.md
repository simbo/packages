---
'@simbo/git-repository': patch
---

Reject negated refs such as `^HEAD` in `resolveCommit()`.

- `git rev-parse --verify` accepts `^HEAD^{commit}` and prints `^<sha>`, which
  `resolveCommit()` returned as if it were a SHA. It now rejects every result
  that is no full SHA with `unknown-ref`; this `GitRepositoryError` has no
  `cause`.
- `findMergeBase()` rejects such refs the same way.
