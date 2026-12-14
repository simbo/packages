# @simbo/github-actions-tool-install

## 1.1.0

### Minor Changes

- 50cd9b0: Use `@simbo/sha256sums` for the SHA-256 checksum, so that checksums
  are computed and reported the same way across packages.

  - `sha256File()` is re-exported from `@simbo/sha256sums`; same behavior.
  - `ChecksumMismatchError` extends the `ChecksumMismatchError` of
    `@simbo/sha256sums`: `instanceof` works for both, and the new property
    `file` holds the URL. `url`, `expected`, `actual`, `name` and the message
    stay the same.
  - The constructor now stores `expected` and `actual` in lowercase, as the
    documentation of the details always said; this changes only errors created
    with uppercase digests outside of `installTool()`.

## 1.0.1

### Patch Changes

- 2f7847b: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

## 1.0.0

### Major Changes

- 62a0b98: Add package `@simbo/github-actions-tool-install` to download a pinned
  release of a command line tool in a GitHub Action, verify its SHA-256 checksum
  and add it to the tool cache.

  - `installTool()` downloads a release, verifies it against a pinned SHA-256
    checksum, extracts `tar.gz` and `zip` archives or caches a raw binary under
    its name, and returns the path of the executable binary.
  - The release is downloaded and verified on every call, so a tool cache that
    outlives a job on self-hosted runners is never trusted blindly.
  - Invalid options, such as a `binary` that is absolute or leaves the archive,
    throw a `TypeError` before anything is downloaded.
  - A checksum mismatch throws a `ChecksumMismatchError` with the URL, the
    expected and the actual checksum before anything is extracted or cached.
  - `selectPlatform()` picks the entry of a pinned table by `<platform>_<arch>`
    and throws an `UnsupportedPlatformError` that lists the supported keys.
  - `sha256File()` computes the SHA-256 checksum of a file as a stream.
