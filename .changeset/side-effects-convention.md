---
'packages-changelog': patch
---

Declare `sideEffects` in every public package, not only in packages that run in
browsers.

- The steps for a new package in `MAINTAINING.md` ask for `sideEffects` in every
  package: `false`, the CSS files a package ships, or `["./dist/cli.js"]` for a
  CLI.
