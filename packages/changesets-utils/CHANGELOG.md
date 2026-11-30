# @simbo/changesets-utils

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
