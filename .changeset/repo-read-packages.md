---
'packages-changelog': patch
---

Read the workspaces of the repository with `readPackages()` from
`@simbo/monorepo-utils`, which replaces `readWorkspaces()`.

- `scripts/version-bumps.js` and the TypeDoc configuration and its test in
  `sites/packages-typedocs` switch without a change in behavior.
- They still fail if no monorepo is found.
