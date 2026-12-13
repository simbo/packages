---
'@simbo/package-archive': minor
---

Read and write `SHA256SUMS` with `@simbo/sha256sums`, so that `verifyArchive()`
accepts every `SHA256SUMS` with one archive that `sha256sum` writes.

- Digests in uppercase, the binary-mode marker `*`, `\r\n` line endings, empty
  lines and a byte order mark are accepted; the digest is still compared
  exactly.
- Still exactly one entry, a file name without directory or whitespace, ending
  with `.tgz`.
- A malformed line gives a `ChecksumsFormatError` that names the line, with the
  `Sha256SumsFormatError` as `cause`.
- The other messages of `ChecksumsFormatError` name the number of entries or the
  archive name that is not allowed.
- `writeChecksums()` writes the same bytes as before.
