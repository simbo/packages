---
'packages-changelog': patch
---

Check the types in package archives with Are the Types Wrong?

- `check:pack` in every package also runs `attw --pack . --profile esm-only`,
  which resolves the types of every entry point as TypeScript users do and fails
  if an entry point has no types or wrong ones.
- This restores the check that an exported JavaScript file has declarations,
  which the switch to publint dropped.
- `attw` runs its own TypeScript 5.6; `MAINTAINING.md` notes to check it after a
  major update of `typescript`.
