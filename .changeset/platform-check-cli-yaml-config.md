---
'@simbo/platform-check-cli': minor
---

Load configuration files only as YAML.

- The CLI finds `platform-check.config.yml` and `platform-check.config.yaml`; it
  no longer loads `.ts` or `.js` files.
- `--config` rejects files without a `.yml` or `.yaml` extension.
- Remove `defineConfig()`, which only served TypeScript configuration files.
- Drop the dependency on `cosmiconfig-typescript-loader`.

Move a TypeScript or JavaScript configuration to `platform-check.config.yml`.
