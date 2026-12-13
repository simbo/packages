# @simbo/github-utils

## 1.1.0

### Minor Changes

- 174cf15: Add parsing and formatting of the identity of a GitHub repository,
  with host, owner and name, as the pure part of `@simbo/github-repository`.

  - `parseGitHubRepository()` parses `[HOST/]OWNER/NAME`, with `defaultHost`
    (`DEFAULT_HOST`, `github.com`) for a value without host, and throws a
    `GitHubRepositoryFormatError` with the parsed `value` for another format.
  - `parseRemoteUrl()` parses the URL of a Git remote in HTTPS, SSH or SCP-like
    syntax, and returns `undefined` for anything else.
  - `formatGitHubRepository()` formats a repository as `HOST/OWNER/NAME` or
    `OWNER/NAME`.
  - The types `GitHubRepository`, `ParseGitHubRepositoryOptions` and
    `FormatGitHubRepositoryOptions`.
  - Behaves as `parseRepository()`, `parseRemoteUrl()` and `formatRepository()`
    of `@simbo/github-repository`, except for the error class.

## 1.0.1

### Patch Changes

- 6ef59dc: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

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
