---
'@simbo/git-repository': minor
---

Add `listChangedPaths()`, which lists the paths that differ between a commit and
the working tree, like `git diff --name-only <commit>`.

- Resolves the ref with `resolveCommit()`; committed, staged and unstaged
  changes count, untracked files do not.
- Takes `cwd`, `env` and literal `paths`, and returns paths relative to `cwd`,
  sorted by their bytes, without paths outside `cwd`.
- Lists a rename as its old and its new path, whatever `diff.renames` says.
- The option `excludeDeleted` leaves out deleted paths.
- Adds the type `ChangedPathsOptions`.
