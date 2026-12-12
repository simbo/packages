---
'@simbo/changesets-utils': minor
---

Add the option `ref` to read changesets at a commit instead of the working tree.

- `getChangesetStatus()` and `readChangesetFiles()` read the changesets, the
  configuration, the pre mode state, and the packages from a temporary detached
  Git worktree of the commit, without running hooks, and always remove it.
- `since` then compares against the merge base of `ref` and `since`.
- Paths and `rootDir` stay relative to the root of `cwd`.
