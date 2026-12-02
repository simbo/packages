---
'@simbo/platform-check': patch
'@simbo/platform-check-cli': patch
---

Load the configuration file with `@simbo/yaml-config` instead of `cosmiconfig`.

- `ConfigError` comes from `@simbo/yaml-config` and is re-exported unchanged,
  with the same messages, `path` and `cause`.
- Merge keys (`<<`) in the configuration file are resolved.
- A file that cannot be read fails with "Failed to read the config file" instead
  of "Failed to parse the config file".
- A parse error is a `YAMLParseError` from `yaml` instead of a `YAMLException`
  from `js-yaml`.
- `cosmiconfig` is no longer a dependency.
