---
'@simbo/changesets-utils': patch
---

Count only changesets in `.changeset/` of the root with `since`.

- A changed file in a `.changeset/` directory elsewhere in the repository, such
  as in test fixtures, no longer counts as a changed changeset of the same name
  in `getChangesetStatus()` and `readChangesetFiles()`.
