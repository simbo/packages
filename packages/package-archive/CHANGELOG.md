# @simbo/package-archive

## 1.1.0

### Minor Changes

- 15ff145: Read and write `SHA256SUMS` with `@simbo/sha256sums`, so that
  `verifyArchive()` accepts every `SHA256SUMS` with one archive that `sha256sum`
  writes.

  - Digests in uppercase, the binary-mode marker `*`, `\r\n` line endings, empty
    lines and a byte order mark are accepted; the digest is still compared
    exactly.
  - Still exactly one entry, a file name without directory or whitespace, ending
    with `.tgz`.
  - A malformed line gives a `ChecksumsFormatError` that names the line, with
    the `Sha256SumsFormatError` as `cause`.
  - The other messages of `ChecksumsFormatError` name the number of entries or
    the archive name that is not allowed.
  - `writeChecksums()` writes the same bytes as before.

## 1.0.6

### Patch Changes

- @simbo/monorepo-utils@5.0.2

## 1.0.5

### Patch Changes

- @simbo/monorepo-utils@5.0.1

## 1.0.4

### Patch Changes

- Updated dependencies [d9fa170]
- Updated dependencies [d9fa170]
- Updated dependencies [d9fa170]
- Updated dependencies [d9fa170]
  - @simbo/monorepo-utils@5.0.0

## 1.0.3

### Patch Changes

- Updated dependencies [8230927]
  - @simbo/monorepo-utils@4.1.0

## 1.0.2

### Patch Changes

- Updated dependencies [df6192a]
  - @simbo/package-json@2.3.1
  - @simbo/exec-file@1.0.2
  - @simbo/monorepo-utils@4.0.8

## 1.0.1

### Patch Changes

- 1ab56dc: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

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
