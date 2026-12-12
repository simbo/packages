---
'@simbo/github-tags': patch
---

Take the type `Repository` from `@simbo/github-utils` instead of
`@simbo/github-actions-utils`, so the package no longer depends on the GitHub
Actions runtime helpers.

- `Repository` keeps the same shape (`{ owner, repo }`); the result of
  `parseRepository()` of `@simbo/github-actions-utils` still fits.
- The dependencies `@simbo/stringify-error`, `@simbo/github-repository` and
  `is-path-inside` are no longer installed through
  `@simbo/github-actions-utils`.
- The README names the packages its usage example needs.
