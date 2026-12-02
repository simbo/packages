---
'packages-changelog': patch
---

Adapt the repository to `@simbo/git-exec` running Git through execa.

- The tests of `@simbo/git-changes` and `@simbo/git-fixture` expect the new
  message format of `GitError` and the quoting of execa in debug messages.
- The CodeQL exception for `js/second-order-command-line-injection` in
  `MAINTAINING.md` names execa instead of `execFile`.
