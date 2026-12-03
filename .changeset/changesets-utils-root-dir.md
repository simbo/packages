---
'@simbo/changesets-utils': minor
---

Return the root with `.changeset/` as `rootDir` from `getChangesetStatus()` and
`getReleasePlan()`, so that callers can resolve the paths of the results without
finding the root again.

- `rootDir` is the absolute path that `@manypkg/get-packages` finds from `cwd`,
  the same root the Changesets CLI uses; all paths of the results are relative
  to it.
- The status sets `rootDir` also when the configuration is invalid and nothing
  is planned.
- `InvalidChangesetsError` has `rootDir` as well, set by `getReleasePlan()` and
  `getPackagesRequiringChangesets()`; it is an optional second argument of the
  constructor.
- `readChangesetFiles()` and `getPackagesRequiringChangesets()` are unchanged.
