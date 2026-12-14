---
'@simbo/changesets-utils': minor
---

Return the pending changesets of all changesets from `getChangesetStatus()` as
`allPending`, also with `since`.

- With `since`, `pending` covers only the changesets added or changed since the
  merge base, while `allPending` lists every changeset that `changeset version`
  would consume, with the same rules as `pending`. Without `since`, both are
  equal.
- The changesets are read once. With `since`, only the release plan of all
  changesets is assembled a second time, in memory.
- Changesets that Changesets cannot plan, such as invalid files, a changeset for
  an unknown package, or a mixed changeset, are left out. `problems` does not
  change.
