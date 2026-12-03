---
'@simbo/git-constants': patch
---

Deprecate the package in favor of `@simbo/git-refs`, which provides the ref
prefixes and validates and parses ref names.

- Add a deprecation notice and a migration example to the `README.md`.
- Mark all constants as `@deprecated`. `GIT_REFS_PULLS_PREFIX` is wrong: GitHub
  uses `refs/pull/`, which `@simbo/git-refs` provides.
- `GIT_DEFAULT_BRANCH`, `GIT_FOLDER`, `GIT_REFS_PULLS_SUFFIX`, and
  `GIT_SHA_SHORT_LENGTH` get no replacement. Git configures the default branch
  per repository, and the other values are trivial to inline.
- Point the `homepage` to the tag of this release, because the package will be
  removed from the repository.

This is the final release. The package receives no further updates.
