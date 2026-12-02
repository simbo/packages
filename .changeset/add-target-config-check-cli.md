---
'@simbo/target-config-check-cli': major
---

Add package `@simbo/target-config-check-cli` with the CLI `target-config-check`
for `@simbo/target-config-check`.

- Checks the monorepo detected from the working directory, or the nearest
  package at or above it.
- Prints the findings grouped by package and a summary, or the result as JSON
  with `--json`.
- Exits with 0 if every package matches its target, 1 if there are findings, and
  2 on errors.
