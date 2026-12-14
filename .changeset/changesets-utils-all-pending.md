---
'@simbo/changesets-utils': minor
---

Return the pending changesets of all changesets from `getChangesetStatus()` as
`allPending`, also with `since`.

- With `since`, `pending` covers only the changesets added or changed since the
  merge base, while `allPending` lists every changeset that `changeset version`
  would consume, with the same rules as `pending`. Without `since`, both are
  equal.
- The changesets are read once. With `since`, the release plan of all changesets
  is assembled first, and a second plan of the valid changesets since the merge
  base follows only if some valid changesets did not change.
- Changesets with a problem, such as invalid files, a changeset for an unknown
  package, or a mixed changeset, are left out.
