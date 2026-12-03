---
'@simbo/platform-check-cli': major
---

Load TypeScript and the data packages from the checked repository.

- The CLI runs the check with `dependencies: 'repository'`, so the repository's
  own dependency updates keep the data current.
- `web-features` and `@mdn/browser-compat-data` are optional peer dependencies;
  `typescript` stays a peer dependency.
- Data findings name the repository as the dependent instead of
  `@simbo/platform-check`.

Migration: add `typescript@6`, `@mdn/browser-compat-data@8` and, for browser
environments, `web-features@3` as devDependencies of the repository root.
Otherwise the check fails with an error that says what to add.
