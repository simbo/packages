# @simbo/git-refs

## 1.0.0

### Major Changes

- 4e9a630: Add package `@simbo/git-refs` to validate Git ref names, parse refs
  and provide the common ref prefixes.

  - `findRefNameProblem()`, `isValidRefName()` and `assertRefName()` check names
    by the rules of `git check-ref-format`, with the options `allowOneLevel` and
    `branch`, and report a `reason` such as `double-dot` or `trailing-slash`.
  - `parseRef()` splits a full ref into its type (`branch`, `tag`, `remote`,
    `pull` or `other`) and the name below its prefix.
  - The constants `GIT_REFS_PREFIX`, `GIT_REFS_HEADS_PREFIX`,
    `GIT_REFS_TAGS_PREFIX`, `GIT_REFS_REMOTES_PREFIX` and
    `GIT_REFS_PULL_PREFIX`.
