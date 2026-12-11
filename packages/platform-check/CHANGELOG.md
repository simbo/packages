# @simbo/platform-check

## 2.0.4

### Patch Changes

- @simbo/find-up-package@4.0.2
  - @simbo/yaml-config@1.0.4
  - @simbo/monorepo-utils@5.0.2

## 2.0.3

### Patch Changes

- @simbo/find-up-package@4.0.1
  - @simbo/yaml-config@1.0.3
  - @simbo/monorepo-utils@5.0.1

## 2.0.2

### Patch Changes

- d9fa170: Find the checked packages with `findPackagePaths()` from
  `@simbo/monorepo-utils`.

  - The root and, in a monorepo, all workspaces are read as before, and packages
    without a `package.json` are still skipped.
  - `resolveRoot()` stays public API and is unchanged.

- Updated dependencies [d9fa170]
- Updated dependencies [d9fa170]
- Updated dependencies [d9fa170]
- Updated dependencies [d9fa170]
  - @simbo/monorepo-utils@5.0.0

## 2.0.1

### Patch Changes

- 8230927: Resolve the root of the checked repository with `findPackageRoot()`
  from `@simbo/monorepo-utils`.

  - The root is resolved as before: the monorepo root, else the nearest package
    at or above the working directory.
  - `@simbo/target-config-check` no longer depends on `@simbo/find-up-package`
    directly.

- Updated dependencies [8230927]
  - @simbo/monorepo-utils@4.1.0

## 2.0.0

### Major Changes

- df6192a: Make `web-features` and `@mdn/browser-compat-data` optional peer
  dependencies instead of dependencies.

  - The repository that runs the check provides the data packages and keeps them
    current; the library no longer brings its own.
  - The check loads only the data packages that the checked environments need:
    `@mdn/browser-compat-data` for TypeScript settings, `web-features` in
    addition for `browser` and `universal` environments, neither without presets
    or workspaces to check.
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

### Patch Changes

- Updated dependencies [df6192a]
  - @simbo/find-up-package@4.0.0
  - @simbo/monorepo-utils@4.0.8
  - @simbo/yaml-config@1.0.2
  - @simbo/zodpak@2.1.0

## 1.2.1

### Patch Changes

- @simbo/find-up-package@3.0.6
  - @simbo/monorepo-utils@4.0.7

## 1.2.0

### Minor Changes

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

- 246651c: Load TypeScript and the data packages on use, optionally from the
  repository root, so that the library can be bundled.

  - Add the option `dependencies`: `'own'` (default) loads `typescript`,
    `web-features` and `@mdn/browser-compat-data` of the library as before,
    `'repository'` loads those that the repository root resolves.
  - Load all three only through `import()` of the `main` entry of the package
    found in the `node_modules` folders, never by a static import, so that a
    bundler does not include them; with `'repository'`, the check does not read
    the location of the library.
  - In `'repository'` mode, data findings name the repository as the dependent,
    with the range from its `dependencies` or `devDependencies`.
  - Add `MissingDependencyError` for a package that cannot be found and
    `UnsupportedDependencyError` for a repository version outside `typescript`
    6, `web-features` 3 or `@mdn/browser-compat-data` 8; both name the package,
    the supported range and the directory, and say what to install.
  - Add `typescript.path` to the result: the directory that TypeScript was
    loaded from.
  - `dependencies` is not a configuration file option.

  With `'repository'`, the repository root must depend on these three packages;
  otherwise the check throws one of the new errors.

- 246651c: Share the root resolution and the grouping of findings between the
  library and the CLI.

  - `@simbo/platform-check` exports `resolveRoot({ workingDir })`: the monorepo
    root, else the nearest package, with `monorepo` telling which.
  - `@simbo/platform-check` exports `groupFindings()` and the type
    `FindingGroup`, moved from the CLI.
  - `@simbo/platform-check-cli` uses both and no longer depends on
    `@simbo/find-up-package` and `@simbo/monorepo-utils`.

### Patch Changes

- 246651c: Respect `droppedNodeLines` in the `.nvmrc` check.

  - `.nvmrc` follows the Active LTS release line unless `droppedNodeLines` drops
    it; then it follows the highest supported line with LTS status, Active or
    Maintenance.
  - Without an Active LTS line or without such a line, `.nvmrc` is not checked,
    as before without an Active LTS line.
  - The finding names the expected line, such as "is not the highest supported
    LTS Node.js 24".

## 1.1.4

### Patch Changes

- 90d5b2a: Declare `sideEffects`, so that bundlers can drop the modules of the
  package that are not used, also for packages that run in Node.js.

  - Libraries and configurations declare `sideEffects: false`; none of their
    modules changes global state when it is imported.
  - CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
    loaded.

- Updated dependencies [90d5b2a]
  - @simbo/find-up-package@3.0.5
  - @simbo/monorepo-utils@4.0.6
  - @simbo/yaml-config@1.0.2
  - @simbo/zodpak@2.1.0

## 1.1.3

### Patch Changes

- cf30165: Run from the nearest package at or above the working directory if
  there is no monorepo, instead of passing without checking anything.

  - Without a monorepo, the check and the CLI use the nearest directory with a
    `package.json` at or above the working directory as the root, so they work
    from subdirectories, like in a monorepo.
  - `platformCheck()` throws an error if there is no `package.json` at or above
    the working directory; before, it checked no package and reported no
    findings.

## 1.1.2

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

## 1.1.1

### Patch Changes

- 67c7be1: Use the defaults for a configuration file with only comments instead
  of failing to parse it.

  - A file with only blank lines, comments and the document markers `---` and
    `...` is a configuration with the defaults, like an empty file.

## 1.1.0

### Minor Changes

- 3b5245a: Load the configuration file of the platform check with
  `loadConfig()`, so that tools other than the CLI can read the same
  `platform-check.config.yml`.

  - Add `loadConfig({ cwd, file })`: it searches `platform-check.config.yml` and
    `platform-check.config.yaml` in `cwd`, or loads `file` relative to `cwd`,
    and returns the validated configuration and its path relative to `cwd`.
    Without a file, it returns the defaults.
  - Add `configSchema` and `validateConfig()` for the options that a
    configuration file may contain: all options except `workingDir`, `date` and
    `fetch`.
  - Add `ConfigError` with the path of the file for files that are not YAML, do
    not exist, or cannot be parsed or validated.
  - Add the types `Config`, `ValidatedConfig`, `LoadConfigOptions`,
    `LoadedConfig` and `ConfigErrorDetails`.
  - Add `cosmiconfig` as a dependency.

## 1.0.1

### Patch Changes

- 6b70f11: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

## 1.0.0

### Major Changes

- 429be5e: Add package `@simbo/platform-check` to check whether the Node.js and
  ECMAScript platform targets of a repository are still current.

  - Checks `engines.node` of the root and all workspaces, private ones included,
    against the release lines that Node.js maintains, `@types/node` against the
    lowest of them, and `.nvmrc` against the Active LTS line, using the Node.js
    release schedule.
  - Derives the TypeScript sub-libs, `target` and `resolveJsonModule` that the
    lowest supported Node.js version (MDN browser-compat-data) and browsers that
    are Baseline Widely Available on the date of the check (web-features)
    support, with `universal` requiring both.
  - Compares them with shared presets in both directions and with the
    configurations of every workspace, following project references, for
    settings that are ahead of its environment.
  - Accepts release lines that are dropped early and libs that a workspace
    provides beyond its environment, each with a reason, and reports such
    entries once they no longer apply.
  - Reports sub-libs and targets of the installed TypeScript that its mapping
    does not cover, keys of the mapping that the data does not know, and data
    packages, its own and those of Browserslist, that are older than 60 days
    while a newer version exists within or outside the range of their dependent.
  - Tells for each finding whether to raise, lower, add, remove or update a
    setting.
