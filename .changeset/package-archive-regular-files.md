---
'@simbo/package-archive': patch
---

Reject symbolic links and other non-regular files for `SHA256SUMS` and the
archive in `verifyArchive()`.

- `SHA256SUMS` and the archive are checked with `lstat` before they are read or
  hashed, so a link can no longer make `verifyArchive()` verify a file outside
  the directory while it returns a path inside it.
- `SHA256SUMS` that is no regular file throws a `ChecksumsFormatError`, an
  archive that is no regular file an `ArchiveReadError`, such as "… is a
  symbolic link; expected a regular file.". A missing file keeps its error.

Directories that relied on symbolic links for `SHA256SUMS` or the archive now
fail; copy the files into the directory instead.
