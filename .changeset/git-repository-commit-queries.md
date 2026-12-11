---
'@simbo/git-repository': minor
---

Add `listRemoteBranches()`, `countCommits()` and `toRevisionArguments()` to
query remote-tracking branches and count commits.

- `listRemoteBranches()` lists the remote-tracking branches as
  `{ remote, name, ref }`, of all remotes or of `remote` only, without the
  symbolic `<remote>/HEAD`. Refs are split with `parseRef()` of
  `@simbo/git-refs` and by the configured remotes, so remote names that contain
  `/` are supported; refs of no configured remote are split after their first
  path segment.
- `countCommits()` counts the commits of a `CommitSelection`: `include`,
  `exclude` and `excludeRemoteBranches` (`true` or `{ except }` with branch
  names on any remote). It resolves every revision with `resolveCommit()`, so
  unknown revisions reject with `unknown-ref`, or `missing-history` in a shallow
  clone, and ranges or revisions that start with a dash are never read as such.
- `toRevisionArguments()` builds the arguments of a selection for other Git
  commands, such as `git log`. With `except`, `<remote>/HEAD` and the excepted
  branches are excluded by exact `--exclude=<remote>/<branch>` patterns, since a
  glob such as `*/<branch>` would also match `origin/feature/<branch>`; all
  revisions follow `--end-of-options`. With `except`, it throws a `TypeError`
  for a remote-tracking branch whose ref is invalid or does not match its remote
  and name.
- New types `RemoteBranch`, `RemoteBranchesOptions`, `CommitSelection` and
  `CountCommitsOptions`.
- `listRemoteBranches()` rejects with `missing-remote` for a remote that is not
  configured and has no branches; this `GitRepositoryError` has no `cause`.
- New runtime dependency `@simbo/git-refs`.
