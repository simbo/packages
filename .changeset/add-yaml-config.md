---
'@simbo/yaml-config': major
---

Add package `@simbo/yaml-config` to load a YAML configuration file and validate
it with a zod schema.

- `loadYamlConfig()` loads the first existing file of `searchPlaces` in `cwd`,
  or a given `file` relative to `cwd`, and resolves to `undefined` without a
  file.
- A given `file` must have the extension `.yml` or `.yaml`, whatever its case,
  and must exist.
- Files are parsed with `yaml`; a file without content, such as one with only
  comments or a document marker, is validated as an empty object.
- The configuration is validated with a zod schema and returned with its path
  relative to `cwd`.
- Failures throw a `ConfigError` with the path and the parse or validation error
  as `cause`.
