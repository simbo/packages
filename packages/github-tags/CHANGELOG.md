# @simbo/github-tags

## 1.0.6

### Patch Changes

- @simbo/github-actions-utils@1.4.1

## 1.0.5

### Patch Changes

- Updated dependencies [e730eb8]
- Updated dependencies [e730eb8]
  - @simbo/github-actions-utils@1.4.0

## 1.0.4

### Patch Changes

- @simbo/github-actions-utils@1.3.3

## 1.0.3

### Patch Changes

- @simbo/github-actions-utils@1.3.2

## 1.0.2

### Patch Changes

- @simbo/github-actions-utils@1.3.1

## 1.0.1

### Patch Changes

- 60a7e04: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

## 1.0.0

### Major Changes

- 0a53c67: Add package `@simbo/github-tags` to read, list, create and move Git
  tags of a GitHub repository through the API.

  - `readTag()` resolves a tag to its commit, following annotated tag objects,
    with its kind and message.
  - `listTagNames()` lists the tags with a prefix across all pages.
  - `createTag()` creates lightweight or annotated tags and accepts an existing
    tag of the same kind on the same commit, also after a race.
  - `moveTag()` creates a tag or moves it with a forced update.
  - `GitHubTagError` reports conflicts, tags that are not allowed, and tags that
    do not point to a commit.

### Patch Changes

- Updated dependencies [0a53c67]
  - @simbo/github-actions-octokit@1.2.0
