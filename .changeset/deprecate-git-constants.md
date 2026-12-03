---
'@simbo/git-constants': patch
---

Deprecate the package in favor of `@simbo/git-refs`, which exports
`GIT_REFS_PREFIX`, `GIT_REFS_HEADS_PREFIX`, `GIT_REFS_TAGS_PREFIX`,
`GIT_REFS_REMOTES_PREFIX`, and `GIT_REFS_PULL_PREFIX`, and validates and parses
ref names.

- Add a deprecation notice and a migration example to the `README.md`.
- Mark all constants as `@deprecated`. `GIT_REFS_PULLS_PREFIX` is wrong: GitHub
  uses `refs/pull/`, which `GIT_REFS_PULL_PREFIX` of `@simbo/git-refs` provides.
- `GIT_DEFAULT_BRANCH`, `GIT_FOLDER`, `GIT_REFS_PULLS_SUFFIX`, and
  `GIT_SHA_SHORT_LENGTH` get no replacement. Git configures the default branch
  per repository, and the other values are trivial to inline.
- Point the `homepage` to the tag of this release, because the package will be
  removed from the repository.

This is the final release. The package receives no further updates.
