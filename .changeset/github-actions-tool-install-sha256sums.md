---
'@simbo/github-actions-tool-install': minor
---

Use `@simbo/sha256sums` for the SHA-256 checksum, so that checksums are computed
and reported the same way across packages.

- `sha256File()` is re-exported from `@simbo/sha256sums`; same behavior.
- `ChecksumMismatchError` extends the `ChecksumMismatchError` of
  `@simbo/sha256sums`: `instanceof` works for both, and the new property `file`
  holds the URL. `url`, `expected`, `actual`, `name` and the message stay the
  same.
- The constructor now stores `expected` and `actual` in lowercase, as the
  documentation of the details always said; this changes only errors created
  with uppercase digests outside of `installTool()`.
