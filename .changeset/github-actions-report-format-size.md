---
'@simbo/github-actions-report': minor
---

Add `formatSize()` to show file sizes with binary units, such as `3.5 KiB`.

- Sizes below 1 KiB are shown in bytes, such as `512 B`; larger sizes with one
  decimal place in `KiB`, `MiB`, `GiB`, or `TiB`.
- It picks the largest unit that keeps the rounded value below 1024, so one byte
  less than 1 MiB is `1.0 MiB`.
- A size that is not a non-negative integer throws a `RangeError`.
- The package description and keywords mention file sizes.
