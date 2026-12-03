---
'@simbo/rollup-github-actions-config': patch
---

Keep the `with` keyword of import attributes in bundles.

- Rollup writes `assert` by default, which Node.js 22 and later reject, such as
  for `import(url, { with: { type: 'json' } })`.
- The peer dependency on `rollup` is raised to ^4.15.0, the first version with
  the option `output.importAttributesKey`.

Impact: with Rollup 4.0 to 4.14, package managers report an unmet peer
dependency, which fails the installation with strict peer dependencies; update
Rollup to ^4.15.0.
