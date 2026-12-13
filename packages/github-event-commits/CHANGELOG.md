# @simbo/github-event-commits

## 1.0.11

### Patch Changes

- Updated dependencies [941018c]
  - @simbo/git-repository@2.5.0

## 1.0.10

### Patch Changes

- Updated dependencies [22f4efd]
- Updated dependencies [22f4efd]
- Updated dependencies [22f4efd]
  - @simbo/git-repository@2.4.0

## 1.0.9

### Patch Changes

- Updated dependencies [6e55e7d]
  - @simbo/git-repository@2.3.0

## 1.0.8

### Patch Changes

- Updated dependencies [174cf15]
  - @simbo/github-utils@1.1.0

## 1.0.7

### Patch Changes

- 428c478: Read the event range with `@simbo/github-utils` instead of
  `@simbo/github-actions-utils`, so the package no longer depends on the GitHub
  Actions runtime.

  - `getEventRange()` and the type `EventRange` come from `@simbo/github-utils`;
    `EventCommits.range` keeps the same shape.
  - The dependencies `@actions/core`, `@simbo/stringify-error`,
    `@simbo/github-repository` and `is-path-inside` are no longer installed
    through `@simbo/github-actions-utils`.

## 1.0.6

### Patch Changes

- Updated dependencies [1a9458d]
  - @simbo/git-repository@2.2.0
  - @simbo/github-actions-utils@1.4.1

## 1.0.5

### Patch Changes

- Updated dependencies [e730eb8]
- Updated dependencies [e730eb8]
  - @simbo/github-actions-utils@1.4.0

## 1.0.4

### Patch Changes

- @simbo/git-repository@2.1.3
  - @simbo/github-actions-utils@1.3.3

## 1.0.3

### Patch Changes

- @simbo/git-repository@2.1.2
  - @simbo/github-actions-utils@1.3.2

## 1.0.2

### Patch Changes

- @simbo/git-repository@2.1.1
  - @simbo/github-actions-utils@1.3.1

## 1.0.1

### Patch Changes

- 29c7e87: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

## 1.0.0

### Major Changes

- e15d69f: Add package `@simbo/github-event-commits` to resolve the commits a
  GitHub workflow event introduces in a Git repository.

  - `getEventCommits()` resolves the commits of a `pull_request`,
    `pull_request_target`, `merge_group` or `push` event from its name and
    payload; `resolveEventCommits()` resolves a range of `getEventRange()`.
  - With a base in the repository, it selects the commits from the base to the
    head.
  - For a new branch or tag, or a push whose base a force push removed from a
    complete clone, it selects the commits that no other remote-tracking branch
    contains, or the whole history if there is no other one.
  - The result holds the kind of selection, the reason for a fallback, the
    selection with full SHAs, the number of commits, whether the clone is
    shallow, and revision arguments for `git log` or `git rev-list` that end
    with `--end-of-options`.
  - A missing commit rejects with `EventCommitsError`, which names the commit
    and tells whether the clone is shallow.

### Patch Changes

- Updated dependencies [e15d69f]
  - @simbo/github-actions-utils@1.3.0
