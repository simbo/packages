---
'@simbo/changesets-utils': minor
---

Add the option `ref` to read changesets at a commit instead of the working tree.

- `getChangesetStatus()` and `readChangesetFiles()` read the changesets, the
  configuration, the pre mode state, and the packages from a temporary detached
  Git worktree of the commit and always remove it.
- Hooks of the repository, the Git LFS filter, and the file system monitor do
  not run, so no network access is needed.
- It works in Git hooks: its Git commands run without the variables that tie Git
  to one repository, such as `GIT_INDEX_FILE` and `GIT_DIR`, so that the index
  of a commit in progress stays untouched.
- The worktree comes from `@simbo/git-temporary-worktree`, a new dependency.
- A ref missing from a shallow clone throws a `MissingHistoryError`, which now
  takes the option `missing: 'commit'` for this case.
- `since` then compares against the merge base of `ref` and `since`.
- Paths and `rootDir` stay relative to the root of `cwd`.
