---
'packages-changelog': patch
---

Check package archives with publint instead of a repository script.

- `check:pack` in every package runs `publint --pack pnpm --strict`, which lints
  the archive that `pnpm pack` creates and fails on errors and warnings.
- Remove `scripts/check-pack.js`. The check that an exported JavaScript file has
  a declaration file next to it is dropped; publint does not cover it.
- The release still verifies that an archive has no workspace ranges.
