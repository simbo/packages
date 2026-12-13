---
'@simbo/github-actions-utils': major
---

Move the pure helpers and types for GitHub data to `@simbo/github-utils`, so
this package keeps only what is bound to the GitHub Actions runtime.

- Removed `isCommitSha()`, `isZeroSha()`, `getEventRange()`, `readEventValue()`,
  `readEventString()` and the types `Repository`, `EventRange`, `RangeEventName`
  and `EventPathSegment`; import them from `@simbo/github-utils`, where they
  behave the same.
- `parseRepository()` still returns `{ owner, repo }`, now typed as `Repository`
  of `@simbo/github-utils`, which this package depends on.
- `parseRepository()` validates with `parseGitHubRepository()` of
  `@simbo/github-utils`, with the same errors; for an `owner/repo` value with
  invalid characters, the `GitHubRepositoryFormatError` is the `cause`. The
  dependency `@simbo/github-repository`, and with it its Git packages, is no
  longer installed.
- `readEventPayload()` and the type `EventPayload` stay in this package.
- Migration: replace
  `import { getEventRange, readEventPayload } from '@simbo/github-actions-utils';`
  with `import { readEventPayload } from '@simbo/github-actions-utils';` and
  `import { getEventRange } from '@simbo/github-utils';`.
