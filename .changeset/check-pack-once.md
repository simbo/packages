---
'packages-changelog': patch
---

Pack each package once for the archive check.

- `check:pack` packs with `pnpm pack` into `node_modules/.cache/check-pack/` and
  runs publint and `attw` on that archive.
- `attw` checks the archive that the release publishes instead of packing its
  own with `npm pack`.
