---
'@simbo/changesets-utils': patch
---

Read a `.changeset/pre.json` of Changesets 2 without changing files in
`getChangesetStatus()` and `getPackagesRequiringChangesets()`.

- `readPreState()` of `@changesets/pre` migrated such a state on every read: it
  moved the changesets that `changesets` lists to `.changeset/pre/` and rewrote
  `pre.json`, in the working tree of the caller.
- The state is now migrated in memory. The listed changesets keep their paths in
  `files` and are left out of the plan in pre mode, as after the migration. They
  are still checked, as Changesets checks the changesets of earlier pre
  releases.
- `changesets` that are not a list of IDs are reported as a problem of
  `pre.json`.
- `@changesets/pre` is no longer a dependency.

A `pre.json` whose `changesets` are not a list of IDs, and an invalid changeset
that such a state lists, now fail the status with a problem.
