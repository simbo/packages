---
'@simbo/platform-check': patch
'@simbo/platform-check-cli': patch
---

Run from the nearest package at or above the working directory if there is no
monorepo, instead of passing without checking anything.

- Without a monorepo, the check and the CLI use the nearest directory with a
  `package.json` at or above the working directory as the root, so they work
  from subdirectories, like in a monorepo.
- `platformCheck()` throws an error if there is no `package.json` at or above
  the working directory; before, it checked no package and reported no findings.
