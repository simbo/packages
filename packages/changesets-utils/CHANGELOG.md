# @simbo/changesets-utils

## 1.2.7

### Patch Changes

- Updated dependencies [22f4efd]
- Updated dependencies [22f4efd]
- Updated dependencies [22f4efd]
  - @simbo/git-repository@2.4.0

## 1.2.6

### Patch Changes

- Updated dependencies [6e55e7d]
  - @simbo/git-repository@2.3.0

## 1.2.5

### Patch Changes

- Updated dependencies [1a9458d]
  - @simbo/git-repository@2.2.0

## 1.2.4

### Patch Changes

- @simbo/git-repository@2.1.3

## 1.2.3

### Patch Changes

- @simbo/git-repository@2.1.2

## 1.2.2

### Patch Changes

- @simbo/git-repository@2.1.1

## 1.2.1

### Patch Changes

- Updated dependencies [aa68f8e]
- Updated dependencies [aa68f8e]
  - @simbo/git-repository@2.1.0

## 1.2.0

### Minor Changes

- 34102ee: Update `@simbo/git-repository` to 2.0.0.

  The `GitRepositoryError` that the functions reject with, for example for a
  directory outside a repository, now comes from `@simbo/git-repository` 2.0.0.
  Code that checks it with `instanceof` needs the class of that version, so
  update a direct dependency on `@simbo/git-repository` to ^2.0.0 as well.

- 34102ee: Set the `cause` of `MissingHistoryError` to the `GitRepositoryError`
  of `@simbo/git-repository`.

  - The constructor takes the options of `Error` as a second, optional argument.

### Patch Changes

- 34102ee: Find the merge base with `findMergeBase()` of
  `@simbo/git-repository`.

  - The detection of a shallow clone without the ref or the merge base moves to
    `@simbo/git-repository`; `MissingHistoryError` stays the same.
  - An unknown ref rejects with the message of `@simbo/git-repository`, such as
    `Cannot resolve the Git ref "main" to a commit.`, which also names `HEAD` if
    `HEAD` is the unknown ref.
  - A `git merge-base` that fails for another reason than missing common history
    rejects with its `GitError` instead of a message about missing history.

- Updated dependencies [34102ee]
- Updated dependencies [34102ee]
  - @simbo/git-repository@2.0.0

## 1.1.1

### Patch Changes

- ba88edd: List changed files in directories whose names start with two dots
  under their package.

  - For a package that counts as changed, `getPackagesRequiringChangesets()` now
    includes files such as `packages/a/..config/x.md` in `files`; before, they
    counted as outside of the package.
  - Whether a package counts as changed still follows
    `getChangedPackagesSinceRef()` of `@changesets/git`, which ignores such
    files; the README documents this limitation.
  - The containment check uses the new dependency `is-path-inside` (^4.0.0).

- @simbo/git-repository@1.0.1

## 1.1.0

### Minor Changes

- 15f3da4: Return the root with `.changeset/` as `rootDir` from
  `getChangesetStatus()` and `getReleasePlan()`, so that callers can resolve the
  paths of the results without finding the root again.

  - `rootDir` is the absolute path that `@manypkg/get-packages` finds from
    `cwd`, the same root the Changesets CLI uses; all paths of the results are
    relative to it.
  - The status sets `rootDir` also when the configuration is invalid and nothing
    is planned.
  - `InvalidChangesetsError` has `rootDir` as well, set by `getReleasePlan()`
    and `getPackagesRequiringChangesets()`; it is an optional second argument of
    the constructor.
  - `readChangesetFiles()` and `getPackagesRequiringChangesets()` are unchanged.

## 1.0.5

### Patch Changes

- 699ab06: Resolve refs and detect shallow clones with `@simbo/git-repository`.

  - `resolveMergeBase()` uses `resolveCommit()` and `isShallowRepository()`
    instead of its own Git commands.
  - Outside a repository, the functions that compare with a ref now reject with
    the `GitRepositoryError` of `@simbo/git-repository` instead of a `GitError`.

## 1.0.4

### Patch Changes

- 90d5b2a: Declare `sideEffects`, so that bundlers can drop the modules of the
  package that are not used, also for packages that run in Node.js.

  - Libraries and configurations declare `sideEffects: false`; none of their
    modules changes global state when it is imported.
  - CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
    loaded.

- Updated dependencies [90d5b2a]
  - @simbo/git-exec@1.1.1
  - @simbo/stringify-error@3.1.0

## 1.0.3

### Patch Changes

- Updated dependencies [dad1eeb]
  - @simbo/git-exec@1.1.0

## 1.0.2

### Patch Changes

- 83007c8: Update dependencies.

  - `@changesets/assemble-release-plan` and `@changesets/types` to ^7.1.0
  - `@changesets/config` to ^4.1.0
  - `@changesets/git` to ^4.0.2
  - `@changesets/pre` to ^3.0.1
  - `@changesets/read` to ^1.1.0, which rewords parse errors of changesets, such
    as `Could not parse changeset: file is empty.` and `Invalid change type` for
    an unknown bump type.
  - `@changesets/should-skip-package` to ^1.0.1

- @simbo/git-exec@1.0.3
  - @simbo/stringify-error@3.1.0

## 1.0.1

### Patch Changes

- acc318f: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

## 1.0.0

### Major Changes

- cc429a7: Add package `@simbo/changesets-utils` to read changesets, their
  release plan, and the packages that require changesets, with the rules of
  Changesets.

  - `readChangesetFiles()` reads the changeset files with `@changesets/read`,
    optionally only those added or changed since the merge base with a Git ref.
  - `getChangesetStatus()` checks all changesets, the configuration, and the pre
    mode state, collects every problem with its file, and returns the release
    plan, whether it releases anything, and the changeset files that
    `changeset version` would consume.
  - `getReleasePlan()` returns the same plan for all changesets and throws an
    `InvalidChangesetsError` with all problems.
  - `getPackagesRequiringChangesets()` returns the changed packages that
    Changesets would version, following `changedFilePatterns`, `ignore`, and
    `privatePackages.version`, with the files that make them count as changed.
  - A shallow clone without the merge base fails with a `MissingHistoryError`
    that asks for the full history.
