---
'@simbo/platform-check': major
---

Make `web-features` and `@mdn/browser-compat-data` optional peer dependencies
instead of dependencies.

- The repository that runs the check provides the data packages and keeps them
  current; the library no longer brings its own.
- With `dependencies: 'repository'`, as in a bundled GitHub Action, nothing
  changes: the check loads them from the repository root.
- The data findings for the library read its ranges from `peerDependencies`.

Migration: with the default `dependencies: 'own'`, install `web-features@3` and
`@mdn/browser-compat-data@8` alongside `@simbo/platform-check`. Otherwise the
check throws a `MissingDependencyError` that says what to install.
