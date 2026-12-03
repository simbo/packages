---
'@simbo/platform-check': major
---

Make `web-features` and `@mdn/browser-compat-data` optional peer dependencies
instead of dependencies.

- The repository that runs the check provides the data packages and keeps them
  current; the library no longer brings its own.
- The check loads only the data packages that the checked environments need:
  `@mdn/browser-compat-data` for TypeScript settings, `web-features` in addition
  for `browser` and `universal` environments, neither without presets or
  workspaces to check.
- `typescript` stays a peer dependency but becomes optional as well, so that
  package managers do not install it where the check loads it from the
  repository, such as for the CLI.
- A missing data package names what the check needs it for, in the message and
  in the new `purpose` of `MissingDependencyError`.
- With `dependencies: 'repository'`, as in a bundled GitHub Action, the check
  loads them from the repository root.
- The data findings for the library read its ranges from `peerDependencies`.

Migration: with the default `dependencies: 'own'`, install `typescript@6`,
`@mdn/browser-compat-data@8` and, for browser environments, `web-features@3`
alongside `@simbo/platform-check`. Otherwise the check throws a
`MissingDependencyError` that says what to install.
