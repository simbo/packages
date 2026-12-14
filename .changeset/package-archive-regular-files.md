---
'@simbo/package-archive': patch
---

Reject symbolic links for the release directory, `SHA256SUMS`, and the archive.

- `verifyArchive()` rejects a directory that is a symbolic link or no directory
  with a `ChecksumsFormatError`, a `SHA256SUMS` that is a symbolic link or no
  regular file with a `ChecksumsFormatError`, and an archive that is a symbolic
  link or no regular file with an `ArchiveReadError`, such as "… is a symbolic
  link; expected a regular file.". A link could make it verify a file outside
  the directory while it returned a path inside it.
- Files are opened once without following a symbolic link (`O_NOFOLLOW`) and
  without blocking on a FIFO, then checked on the open handle; the archive is
  hashed from that handle. `tar` still opens the archive again by its path.
- Only the last component of the directory is checked.
- `writeChecksums()` rejects a directory or archive that is a symbolic link with
  an `ArchiveReadError`, and no longer writes through a symbolic link at
  `SHA256SUMS`.
- A missing directory or file keeps its error.

Releases that link the directory, `SHA256SUMS`, or the archive now fail; copy
the files into the directory instead.
