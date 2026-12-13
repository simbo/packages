# @simbo/sha256sums

## 1.0.1

### Patch Changes

- ebee099: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

## 1.0.0

### Major Changes

- afe29dc: Add package `@simbo/sha256sums` to read, write and check `SHA256SUMS`
  files in the format of `sha256sum`.

  - `parseSha256Sums()` returns the entries with file name and lowercase digest
    in file order; it reads text-mode and binary-mode lines, `\n` and `\r\n`
    line endings, and ignores empty lines and a byte order mark.
  - `parseSha256Sums()` throws `Sha256SumsFormatError` with the line number for
    a malformed line or a duplicate file name; with the option `plainFileNames`,
    also for a file name with a directory, as `isPlainFileName()` checks.
  - `formatSha256Sums()` writes deterministic text: text mode, sorted by the
    UTF-8 bytes of the file names, lowercase digests, a trailing newline.
  - `upsertSha256Sums()` adds or replaces the entry of one file name and keeps
    the lines sorted.
  - `sha256File()` computes the digest of a file as a stream with `node:crypto`.
  - `ChecksumMismatchError` names the file and both digests.
  - No dependencies.
