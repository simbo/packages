# @simbo/yaml-config

## 1.0.4

### Patch Changes

- Updated dependencies [c9005b5]
  - @simbo/accessible@3.2.0

## 1.0.3

### Patch Changes

- Updated dependencies [72bc537]
  - @simbo/accessible@3.1.0

## 1.0.2

### Patch Changes

- 90d5b2a: Declare `sideEffects`, so that bundlers can drop the modules of the
  package that are not used, also for packages that run in Node.js.

  - Libraries and configurations declare `sideEffects: false`; none of their
    modules changes global state when it is imported.
  - CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
    loaded.

- Updated dependencies [90d5b2a]
  - @simbo/accessible@3.0.1
  - @simbo/zodpak@2.1.0

## 1.0.1

### Patch Changes

- 3dc19d7: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

## 1.0.0

### Major Changes

- eb08d7e: Add package `@simbo/yaml-config` to load a YAML configuration file
  and validate it with a zod schema.

  - `loadYamlConfig()` loads the first existing file of `searchPlaces` in `cwd`,
    or a given `file` relative to `cwd`, and resolves to `undefined` without a
    file.
  - A given `file` must have the extension `.yml` or `.yaml`, whatever its case,
    and must exist.
  - Files are parsed with `yaml`; a file without content, such as one with only
    comments or a document marker, is validated as an empty object.
  - Merge keys (`<<`) are resolved, and parser warnings are not printed.
  - The configuration is validated with a zod schema and returned with its path
    relative to `cwd`.
  - Failures throw a `ConfigError` with the path and the read, parse, or
    validation error as `cause`.
  - `zod` is a peer dependency.
