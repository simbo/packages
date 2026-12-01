---
'@simbo/platform-check-cli': major
---

Add package `@simbo/platform-check-cli` with the CLI `platform-check` for
`@simbo/platform-check`.

- Reads the options from `platform-check.config.ts` or
  `platform-check.config.js` in the repository root, or from a file given with
  `--config`.
- Prints the supported Node.js release lines, the expected TypeScript settings
  per environment, the data packages and the findings grouped by message, or the
  result as JSON with `--json`.
- Exits with 0 if everything is current, 1 if there are findings, and 2 on
  errors.
