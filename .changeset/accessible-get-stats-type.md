---
'@simbo/accessible': minor
---

Add `getStatsType()` to get the path type of an `fs.Stats` object, such as the
stats of an opened file handle.

- `getStatsType(stats)` returns the same `PathType` values as `getPathType()`
  for `Stats` and `BigIntStats` from `stat`, `lstat`, or `fstat`, so a caller
  can open a path with `O_NOFOLLOW` and check the opened handle instead of the
  path.
- `'symlink'` only appears for `lstat` results, because `stat` and `fstat`
  follow links.
- `getPathType()` uses `getStatsType()` and behaves as before.
