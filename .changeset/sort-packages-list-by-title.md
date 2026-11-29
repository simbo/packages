---
'packages-changelog': patch
---

Sort the packages list in `PACKAGES.md` by package title.

- `packages-list.config.ts` sets `sortCompareFn` to compare the README titles
  instead of the workspace folders.
