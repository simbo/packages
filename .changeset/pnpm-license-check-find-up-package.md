---
'@simbo/pnpm-license-check-cli': patch
---

Run from the nearest package at or above the working directory if there is no
monorepo, instead of failing in subdirectories.

- Without a monorepo, the CLI uses the nearest directory with a `package.json`
  at or above the working directory as the root, so it finds the configuration
  file from subdirectories, like in a monorepo.
