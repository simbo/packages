# @simbo/github-utils

## 1.0.0

### Major Changes

- 3f60c9b: Add package `@simbo/github-utils` with pure helpers and types for
  GitHub data formats, so that packages which only handle GitHub data no longer
  depend on the GitHub Actions runtime.

  - `readEventValue()` and `readEventString()` read nested values of an event
    payload, safely for any structure.
  - `getEventRange()` reads the range of commits of a pull request, merge group,
    or push event, with the types `EventRange` and `RangeEventName`.
  - `isCommitSha()` and `isZeroSha()` check commit SHAs as GitHub sends them.
  - The type `Repository` (`{ owner, repo }`) addresses a repository as the REST
    API does.
  - The functions behave as the ones of the same name in
    `@simbo/github-actions-utils`.
  - No dependencies and no I/O; runs in Node.js and browsers.
