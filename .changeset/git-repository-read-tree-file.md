---
'@simbo/git-repository': minor
---

Add `readTreeFile()`, which reads a file as it is at a commit, regardless of the
working tree.

- Resolves the ref with `resolveCommit()`; an unknown ref is a
  `GitRepositoryError`.
- Takes a literal path relative to `cwd`, also in a parent directory, and `env`.
- Returns the contents as UTF-8 text, or `undefined` if there is no file at the
  path at that commit, also for a directory or a submodule.
