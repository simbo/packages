# @simbo/github-repository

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
