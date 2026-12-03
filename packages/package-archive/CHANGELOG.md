# @simbo/package-archive

## 1.0.0

### Major Changes

- 4e9a630: Add package `@simbo/package-archive` to verify the package archive of
  a release and to write checksums for it.

  - `verifyArchive()` reads the archive name from a `SHA256SUMS` file with
    exactly one entry, checks the SHA-256 digest, reads `package/package.json`
    from the archive with `tar` without extracting it, checks name and version,
    and rejects `workspace:` ranges.
  - `writeChecksums()` writes `SHA256SUMS` for an archive in the format of
    `sha256sum`.
  - `getReleaseWorkspace()` finds the workspace of a package name in a monorepo
    and checks its version.
  - Throws subclasses of `PackageArchiveError` for each failure, with the values
    involved.

### Patch Changes

- Updated dependencies [4e9a630]
  - @simbo/package-json@2.3.0
  - @simbo/monorepo-utils@4.0.7
