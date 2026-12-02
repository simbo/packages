---
'packages-changelog': patch
---

Remove the `deepmerge-ts` override, since `write-package` 8 requires version 8.

- Remove `write-package>deepmerge-ts` from the overrides in
  `pnpm-workspace.yaml`.
- Remove the `deepmerge-ts` exception from "Security Alerts" in
  `MAINTAINING.md`.
