# @simbo/github-repository

## 2.0.2

### Patch Changes

- Updated dependencies [941018c]
  - @simbo/git-repository@2.5.0

## 2.0.1

### Patch Changes

- Updated dependencies [22f4efd]
- Updated dependencies [22f4efd]
- Updated dependencies [22f4efd]
  - @simbo/git-repository@2.4.0

## 2.0.0

### Major Changes

- f81f981: Move parsing and formatting of repositories to `@simbo/github-utils`,
  so this package keeps only what reads a repository from Git or the
  environment.

  - Removed `parseRepository()`, `parseRemoteUrl()`, `formatRepository()`,
    `DEFAULT_HOST` and the types `GitHubRepository`, `ParseRepositoryOptions`
    and `FormatRepositoryOptions`. Use `parseGitHubRepository()`,
    `parseRemoteUrl()`, `formatGitHubRepository()`, `DEFAULT_HOST` and the types
    `GitHubRepository`, `ParseGitHubRepositoryOptions` and
    `FormatGitHubRepositoryOptions` of `@simbo/github-utils`.
  - `parseGitHubRepository()` throws a `GitHubRepositoryFormatError` with the
    same message instead of a `GitHubRepositoryError` with the reason
    `invalid-repository`, which is removed from `GitHubRepositoryErrorReason`.
  - `getRemoteRepository()` and `getWorkflowRepository()` behave as before and
    return a `GitHubRepository` of `@simbo/github-utils`, which this package
    depends on.
  - Migration: replace
    `import { parseRepository } from '@simbo/github-repository';` with
    `import { parseGitHubRepository } from '@simbo/github-utils';`, and catch
    `GitHubRepositoryFormatError` instead of checking for `invalid-repository`.

## 1.0.8

### Patch Changes

- Updated dependencies [6e55e7d]
  - @simbo/git-repository@2.3.0

## 1.0.7

### Patch Changes

- Updated dependencies [1a9458d]
  - @simbo/git-repository@2.2.0

## 1.0.6

### Patch Changes

- @simbo/git-repository@2.1.3

## 1.0.5

### Patch Changes

- @simbo/git-repository@2.1.2

## 1.0.4

### Patch Changes

- @simbo/git-repository@2.1.1

## 1.0.3

### Patch Changes

- Updated dependencies [aa68f8e]
- Updated dependencies [aa68f8e]
  - @simbo/git-repository@2.1.0

## 1.0.2

### Patch Changes

- Updated dependencies [34102ee]
- Updated dependencies [34102ee]
  - @simbo/git-repository@2.0.0

## 1.0.1

### Patch Changes

- 1ab56dc: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

## 1.0.0

### Major Changes

- 4e9a630: Add package `@simbo/github-repository` to parse, determine and format
  the identity of a GitHub repository: host, owner and name.

  - `parseRepository()` parses `[HOST/]OWNER/NAME` as the GitHub CLI accepts it
    with `--repo`, with `github.com` or `defaultHost` as the default host.
  - `parseRemoteUrl()` parses Git remote URLs in HTTPS, SSH and SCP-like syntax.
  - `getRemoteRepository()` determines the repository from a Git remote, by
    default `origin`; `getWorkflowRepository()` from `GITHUB_REPOSITORY` and
    `GITHUB_SERVER_URL` in GitHub Actions.
  - Hosts are lowercase and keep a port, for GitHub Enterprise Server.
  - `formatRepository()` returns `HOST/OWNER/NAME` or `OWNER/NAME`.
  - Throws a `GitHubRepositoryError` with a `reason`.
