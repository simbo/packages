---
'@simbo/github-event-commits': patch
---

Read the event range with `@simbo/github-utils` instead of
`@simbo/github-actions-utils`, so the package no longer depends on the GitHub
Actions runtime.

- `getEventRange()` and the type `EventRange` come from `@simbo/github-utils`;
  `EventCommits.range` keeps the same shape.
- The dependencies `@actions/core`, `@simbo/stringify-error`,
  `@simbo/github-repository` and `is-path-inside` are no longer installed
  through `@simbo/github-actions-utils`.
