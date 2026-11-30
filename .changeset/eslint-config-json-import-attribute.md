---
'@simbo/eslint-config': major
---

Report JSON imports without the import attribute `type: 'json'` in all
`@eslint/js` configurations.

- `no-restricted-syntax` reports static imports, `export … from` and
  `export * from` of `.json` paths without `with { type: 'json' }`.
- It reports `import()` of `.json` paths without `{ with: { type: 'json' } }`.
- Type-only imports and exports and paths with a query, such as
  `./data.json?url`, are not reported.
- The README explains the rule and that a project's own `no-restricted-syntax`
  replaces these selectors.

Add `with { type: 'json' }` to JSON imports, or the `with` option to dynamic
imports, before updating. `unicorn/prefer-json-import` already adds the
attribute in its fix.
