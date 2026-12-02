---
'packages-changelog': patch
---

Resolve dependencies within their ranges and audit them in the npm dependency
update runbook.

- Run `pnpm update -r` after the `ncu` updates, so that transitive dependencies
  in the lockfile are updated too.
- Run `pnpm audit` and assess remaining findings as security alerts.
- Record updates that change only the lockfile in a `packages-changelog`
  changeset.
