---
'packages-changelog': patch
---

Check the licenses of the production dependencies with
`pnpm run check:licenses`.

- `pnpm-license-check.config.yml` checks all packages in `packages/` and allows
  0BSD, Apache-2.0, BlueOak-1.0.0, BSD-2-Clause, BSD-3-Clause, CC-BY-3.0,
  CC-BY-4.0, CC0-1.0, ISC, MIT, PSF-2.0 and Python-2.0.
- The check runs in `check`, in `preflight` and therefore in the Checks
  workflow, using `pnpm-license-check-cli` from its build output.
- The TypeDoc site documents `@simbo/pnpm-license-check` and
  `@simbo/pnpm-license-check-cli`.
- `MAINTAINING.md` describes what to do when the check fails.
