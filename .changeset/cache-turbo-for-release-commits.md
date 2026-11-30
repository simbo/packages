---
'packages-changelog': patch
---

Reuse the Turbo cache of the released merge in the checks of release commits.

- Release commits on `main`, pushed by the release app with a `ci(release):`
  message, restore the Turbo cache of the latest run on `main`, which is the run
  of the merge they release.
- They change only versions, changelogs, and changesets, so the checks of
  released packages run again and the checks of all other packages come from the
  cache.
- Merges to `main` still start without a cache and check everything.
