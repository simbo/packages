# @simbo/platform-check-cli

## 2.0.4

### Patch Changes

- @simbo/clirk@3.1.2
  - @simbo/platform-check@2.0.4

## 2.0.3

### Patch Changes

- @simbo/clirk@3.1.1
  - @simbo/platform-check@2.0.3

## 2.0.2

### Patch Changes

- Updated dependencies [d9fa170]
  - @simbo/platform-check@2.0.2

## 2.0.1

### Patch Changes

- Updated dependencies [8230927]
  - @simbo/platform-check@2.0.1

## 2.0.0

### Major Changes

- df6192a: Load TypeScript and the data packages from the checked repository.

  - The CLI runs the check with `dependencies: 'repository'`, so the
    repository's own dependency updates keep the data current.
  - `typescript`, `web-features` and `@mdn/browser-compat-data` are optional
    peer dependencies, so that package managers do not install them for the CLI.
  - Data findings name the repository as the dependent instead of
    `@simbo/platform-check`.

  Migration: add `typescript@6`, `@mdn/browser-compat-data@8` and, for browser
  environments, `web-features@3` as devDependencies of the repository root.
  Otherwise the check fails with an error that says what to add.

### Patch Changes

- Updated dependencies [df6192a]
- Updated dependencies [df6192a]
  - @simbo/clirk@3.1.0
  - @simbo/platform-check@2.0.0
  - @simbo/cli-output@3.0.1
  - @simbo/graceful-exit@3.0.2
  - @simbo/user-facing-error@3.1.0
  - @simbo/zodpak@2.1.0

## 1.1.7

### Patch Changes

- @simbo/clirk@3.0.7
  - @simbo/platform-check@1.2.1

## 1.1.6

### Patch Changes

- 246651c: Respect `droppedNodeLines` in the `.nvmrc` check.

  - `.nvmrc` follows the Active LTS release line unless `droppedNodeLines` drops
    it; then it follows the highest supported line with LTS status, Active or
    Maintenance.
  - Without an Active LTS line or without such a line, `.nvmrc` is not checked,
    as before without an Active LTS line.
  - The finding names the expected line, such as "is not the highest supported
    LTS Node.js 24".

- 246651c: Resolve presets from the workspaces and skip default presets that
  nothing resolves.

  - Presets given as package specifiers resolve from the repository root, else
    from the first workspace that resolves them, such as when only the
    workspaces depend on `@simbo/tsconfig`.
  - Default presets that nothing resolves no longer fail the check; the result
    lists them in `skippedPresets`, and the CLI report names them. Presets count
    as the defaults when they equal `DEFAULT_PRESETS`, so this also applies to
    configurations from `loadConfig()` and to the CLI.
  - A preset does not resolve if its file or package is missing; a package
    without the configuration still fails the check.
  - Other presets set in the options or the configuration file must resolve; the
    error now reads "Cannot find the TypeScript configuration … from the
    repository root or a workspace".

- 246651c: Share the root resolution and the grouping of findings between the
  library and the CLI.

  - `@simbo/platform-check` exports `resolveRoot({ workingDir })`: the monorepo
    root, else the nearest package, with `monorepo` telling which.
  - `@simbo/platform-check` exports `groupFindings()` and the type
    `FindingGroup`, moved from the CLI.
  - `@simbo/platform-check-cli` uses both and no longer depends on
    `@simbo/find-up-package` and `@simbo/monorepo-utils`.

- Updated dependencies [246651c]
- Updated dependencies [246651c]
- Updated dependencies [246651c]
- Updated dependencies [246651c]
  - @simbo/platform-check@1.2.0

## 1.1.5

### Patch Changes

- 90d5b2a: Declare `sideEffects`, so that bundlers can drop the modules of the
  package that are not used, also for packages that run in Node.js.

  - Libraries and configurations declare `sideEffects: false`; none of their
    modules changes global state when it is imported.
  - CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
    loaded.

- Updated dependencies [90d5b2a]
  - @simbo/cli-output@3.0.1
  - @simbo/clirk@3.0.6
  - @simbo/find-up-package@3.0.5
  - @simbo/graceful-exit@3.0.2
  - @simbo/monorepo-utils@4.0.6
  - @simbo/platform-check@1.1.4
  - @simbo/user-facing-error@3.1.0
  - @simbo/zodpak@2.1.0

## 1.1.4

### Patch Changes

- cf30165: Run from the nearest package at or above the working directory if
  there is no monorepo, instead of passing without checking anything.

  - Without a monorepo, the check and the CLI use the nearest directory with a
    `package.json` at or above the working directory as the root, so they work
    from subdirectories, like in a monorepo.
  - `platformCheck()` throws an error if there is no `package.json` at or above
    the working directory; before, it checked no package and reported no
    findings.

- Updated dependencies [cf30165]
  - @simbo/platform-check@1.1.3

## 1.1.3

### Patch Changes

- 8ff3f08: Load the configuration file with `@simbo/yaml-config` instead of
  `cosmiconfig`.

  - `ConfigError` comes from `@simbo/yaml-config` and is re-exported unchanged,
    with the same messages, `path` and `cause`.
  - Merge keys (`<<`) in the configuration file are resolved.
  - A file that cannot be read fails with "Failed to read the config file"
    instead of "Failed to parse the config file".
  - A parse error is a `YAMLParseError` from `yaml` instead of a `YAMLException`
    from `js-yaml`.
  - `cosmiconfig` is no longer a dependency.

- Updated dependencies [8ff3f08]
  - @simbo/platform-check@1.1.2

## 1.1.2

### Patch Changes

- 67c7be1: Use the defaults for a configuration file with only comments instead
  of failing to parse it.

  - A file with only blank lines, comments and the document markers `---` and
    `...` is a configuration with the defaults, like an empty file.

- Updated dependencies [67c7be1]
  - @simbo/platform-check@1.1.1

## 1.1.1

### Patch Changes

- 3b5245a: Load the configuration file with `loadConfig()` of
  `@simbo/platform-check`; the format, arguments and output stay the same.

  - Report YAML syntax errors and a missing `--config` file with a clear message
    instead of an internal error.
  - Treat an empty configuration file as a configuration with the defaults
    instead of ignoring it.
  - Load configuration files with an uppercase extension, such as `.YML`.
  - Re-export `configSchema` and `Config` from `@simbo/platform-check`.
  - Remove the `cosmiconfig` dependency.

- Updated dependencies [3b5245a]
  - @simbo/platform-check@1.1.0

## 1.1.0

### Minor Changes

- 4de72c8: Load configuration files only as YAML.

  - The CLI finds `platform-check.config.yml` and `platform-check.config.yaml`;
    it no longer loads `.ts` or `.js` files.
  - `--config` rejects files without a `.yml` or `.yaml` extension.
  - Remove `defineConfig()`, which only served TypeScript configuration files.
  - Drop the dependency on `cosmiconfig-typescript-loader`.

  Move a TypeScript or JavaScript configuration to `platform-check.config.yml`.

## 1.0.1

### Patch Changes

- 6b70f11: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

- Updated dependencies [6b70f11]
  - @simbo/platform-check@1.0.1

## 1.0.0

### Major Changes

- 429be5e: Add package `@simbo/platform-check-cli` with the CLI `platform-check`
  for `@simbo/platform-check`.

  - Reads the options from `platform-check.config.yml`, `.yaml`, `.ts` or `.js`
    in the repository root, or from a file given with `--config`.
  - Prints the supported Node.js release lines, the expected TypeScript settings
    per environment, the data packages and the findings grouped by message, or
    the result as JSON with `--json`.
  - Exits with 0 if everything is current, 1 if there are findings, and 2 on
    errors.

### Patch Changes

- Updated dependencies [429be5e]
  - @simbo/platform-check@1.0.0
