# @simbo/changesets-utils

## 1.5.0

### Minor Changes

- 1b906f9: Return the pending changesets of all changesets from
  `getChangesetStatus()` as `allPending`, also with `since`.

  - With `since`, `pending` covers only the changesets added or changed since
    the merge base, while `allPending` lists every changeset that
    `changeset version` would consume, with the same rules as `pending`. Without
    `since`, both are equal.
  - The changesets are read once. With `since`, the release plan of all
    changesets is assembled first, and a second plan of the valid changesets
    since the merge base follows only if some valid changesets did not change.
  - Changesets with a problem, such as invalid files, a changeset for an unknown
    package, or a mixed changeset, are left out.

### Patch Changes

- 1b906f9: Read a `.changeset/pre.json` of Changesets 2 without changing files
  in `getChangesetStatus()` and `getPackagesRequiringChangesets()`.

  - `readPreState()` of `@changesets/pre` migrated such a state on every read:
    it moved the changesets that `changesets` lists to `.changeset/pre/` and
    rewrote `pre.json`, in the working tree of the caller.
  - The state is now migrated in memory. The listed changesets keep their paths
    in `files` and are left out of the plan in pre mode, as after the migration.
    They are still checked, as Changesets checks the changesets of earlier pre
    releases.
  - `changesets` that are not a list of IDs are reported as a problem of
    `pre.json`.
  - `@changesets/pre` is no longer a dependency.

  A `pre.json` whose `changesets` are not a list of IDs, and an invalid
  changeset that such a state lists, now fail the status with a problem.

- 1b906f9: Report the release plan problems of all changesets from
  `getChangesetStatus()` with `since`, as documented.

  - A changeset for an unknown package or a mixed changeset that did not change
    since the merge base is now in `problems`. Before, only its parse errors
    were.
  - If the valid changesets fail to plan together, nothing is planned, also with
    `since`, and the error is in `problems`.

  A branch with such a changeset from its base now reports a problem that it did
  not report before.

## 1.4.0

### Minor Changes

- adfbbc1: Match consumed changesets in `findConsumedChangesets()` by their
  contents, not only by their paths.

  - A file counts as consumed only if a commit in the history of one of the refs
    deleted a version of it with the same contents as the file in the working
    tree. It uses `listDeletedFiles()` and `hashFiles()` of
    `@simbo/git-repository`.
  - A new changeset that reuses the name of a released one with other contents
    no longer counts as consumed. A released changeset that was added again with
    the same contents still does. A changeset whose text changed after its
    release does not count, and a missing file only counts through pre mode.
  - The new option `ref` compares the files at a commit instead of the working
    tree, for files from `getChangesetStatus({ ref })`.
  - The new option `match: 'path'` keeps the old matching by path alone, which
    also catches a changed text but counts every reuse of a name; `contents` is
    the default. The new type `ConsumedChangesetMatch` describes the option.
  - Changesets that `.changeset/pre.json` at a ref lists still count as before.

## 1.3.1

### Patch Changes

- Updated dependencies [941018c]
  - @simbo/git-repository@2.5.0
  - @simbo/git-temporary-worktree@1.0.3

## 1.3.0

### Minor Changes

- beb92f0: Tell added changesets from modified ones in `getChangesetStatus()`.

  - `added` lists the files of `files` that do not exist at the merge base with
    `since`, `changed` those that exist there and were modified.
  - Without `since`, `added` lists all of `files` and `changed` is empty.

- beb92f0: Add `findConsumedChangesets()` to find changesets that were released
  already.

  - It returns the given files that a commit in the history of one of the refs
    deleted, also behind a merge that brought them back, and those that a merge
    dropped.
  - In pre mode, it also returns those that `.changeset/pre.json` at one of the
    refs lists.
  - It needs the full Git history and throws for unknown refs, with a
    `MissingHistoryError` in a shallow clone.

- beb92f0: Add the option `ref` to read changesets at a commit instead of the
  working tree.

  - `getChangesetStatus()` and `readChangesetFiles()` read the changesets, the
    configuration, the pre mode state, and the packages from a temporary
    detached Git worktree of the commit and always remove it.
  - Hooks of the repository, the Git LFS filter, and the file system monitor do
    not run, so no network access is needed.
  - It works in Git hooks: its Git commands run without the variables that tie
    Git to one repository, such as `GIT_INDEX_FILE` and `GIT_DIR`, so that the
    index of a commit in progress stays untouched.
  - The worktree comes from `@simbo/git-temporary-worktree`, a new dependency.
  - A ref missing from a shallow clone throws a `MissingHistoryError`, which now
    takes the option `missing: 'commit'` for this case.
  - `since` then compares against the merge base of `ref` and `since`.
  - Paths and `rootDir` stay relative to the root of `cwd`.

### Patch Changes

- beb92f0: Count only changesets in `.changeset/` of the root with `since`.

  - A changed file in a `.changeset/` directory elsewhere in the repository,
    such as in test fixtures, no longer counts as a changed changeset of the
    same name in `getChangesetStatus()` and `readChangesetFiles()`.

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
