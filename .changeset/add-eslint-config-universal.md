---
'@simbo/eslint-config': minor
---

Add `universal` configurations for code that runs in Node.js and in browsers.

- `configs.universal.recommended` and the `universal` variation of every
  configuration superset except `nConfigs`.
- The `@eslint/js` superset reports Node.js, browser and web worker globals
  except `console`, and imports of `node:` modules.
- The `ConfigsRecord` type has a new `universal` key.
