---
'packages-changelog': patch
---

Raise the test and hook timeouts of packages whose tests run real Git to 20
seconds.

- `git-repository`, `git-fixture`, `git-changes`, and `github-event-commits`
  timed out at the default 5 seconds when several test runs, such as parallel
  `pnpm preflight` runs, loaded the machine; measured tests took up to 9
  seconds.
- `changesets-utils` and `git-temporary-worktree` already use 20 seconds.
