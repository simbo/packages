# @simbo/github-actions-octokit

## 1.2.0

### Minor Changes

- 0a53c67: Add helpers for expected failures of GitHub API requests.

  - `ignoreNotFound()` resolves a request that fails with 404 Not Found to
    `undefined` and rejects with every other error.
  - `HTTP_STATUS` names the statuses `NOT_FOUND` (404) and
    `UNPROCESSABLE_ENTITY` (422) for `hasStatus()`.

## 1.1.0

### Minor Changes

- c3564b6: Add helpers for expected failures of GitHub API requests.

  - `ignoreNotFound()` resolves a request that fails with 404 Not Found to
    `undefined` and rejects with every other error.
  - `HTTP_STATUS` names the statuses `NOT_FOUND` (404) and
    `UNPROCESSABLE_ENTITY` (422) for `hasStatus()`.

## 1.0.3

### Patch Changes

- 90d5b2a: Declare `sideEffects`, so that bundlers can drop the modules of the
  package that are not used, also for packages that run in Node.js.

  - Libraries and configurations declare `sideEffects: false`; none of their
    modules changes global state when it is imported.
  - CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
    loaded.

## 1.0.2

### Patch Changes

- b19dfba: Move types into type files so that they can be imported on their own.

  - The package entry points export the same types as before.
  - Modules that need only a type import it from its type file with
    `import type`.

## 1.0.1

### Patch Changes

- 5bf43d7: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

## 1.0.0

### Major Changes

- 3222348: Add `@simbo/github-actions-octokit` to create an Octokit client for
  GitHub Actions that waits and retries on rate limits.

  - `createOctokit()` authenticates with a token through `getOctokit` from
    `@actions/github` and passes further options on.
  - Requests that hit the primary or secondary rate limit are retried up to
    `RATE_LIMIT_MAX_RETRIES` (4) times with `@octokit/plugin-throttling`, and
    `shouldRetryOnRateLimit()` logs each decision as a warning.
  - `hasStatus()` checks whether an error has a given HTTP status.
