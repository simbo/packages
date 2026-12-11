# @simbo/git-refs

## 1.1.0

### Minor Changes

- f1a14ee: Add the option `tag` to check short tag names like `git tag` does.

  - A name such as `v1.2.3` is checked as `refs/tags/<name>`.
  - It must neither start with `-` (`leading-dash`) nor be `HEAD` (`head`).
  - `RefNameOptions` is now a union of `BranchRefNameOptions` and
    `TagRefNameOptions`, so the types do not allow `branch` and `tag` together;
    combining them at runtime throws a `TypeError`.

## 1.0.1

### Patch Changes

- 1ab56dc: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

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
