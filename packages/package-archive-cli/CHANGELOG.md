# @simbo/package-archive-cli

## 1.0.18

### Patch Changes

- @simbo/github-repository@2.0.2

## 1.0.17

### Patch Changes

- @simbo/github-repository@2.0.1

## 1.0.16

### Patch Changes

- Updated dependencies [15ff145]
  - @simbo/package-archive@1.1.0

## 1.0.15

### Patch Changes

- Updated dependencies [f81f981]
  - @simbo/github-repository@2.0.0

## 1.0.14

### Patch Changes

- @simbo/github-repository@1.0.8

## 1.0.13

### Patch Changes

- 42b9bc2: Parse and format the repository with `@simbo/github-utils` instead of
  `@simbo/github-repository`, which the CLI now uses only to read the repository
  from the Git remote.

  - `--repo` is parsed with `parseGitHubRepository()`; an invalid value still
    fails with the same message and hint.
  - The repository is printed with `formatGitHubRepository()`, unchanged.

## 1.0.12

### Patch Changes

- @simbo/github-repository@1.0.7

## 1.0.11

### Patch Changes

- @simbo/clirk@3.1.2
  - @simbo/github-repository@1.0.6
  - @simbo/package-archive@1.0.6

## 1.0.10

### Patch Changes

- @simbo/clirk@3.1.1
  - @simbo/github-repository@1.0.5
  - @simbo/package-archive@1.0.5

## 1.0.9

### Patch Changes

- @simbo/release-tag@1.2.1
  - @simbo/github-repository@1.0.4

## 1.0.8

### Patch Changes

- fb00e59: Make clear that the dry run of `publish` is only a preview before the
  real publish.

  - Announce the dry run of `pnpm publish` as a preview in which nothing is
    published yet, and end it with
    `Preview done; nothing has been published yet.`
  - Ask `Publish <name>@<version> to <registry> for real? [y/N]`, with the
    `--registry` value or `the registry shown above`.
  - Name the same registry in the success message, and hint that the registry
    may take a few minutes to show the new version.
  - Show the `--registry` value without user name and password.
  - Describe the preview in the help.

## 1.0.7

### Patch Changes

- @simbo/github-repository@1.0.3

## 1.0.6

### Patch Changes

- Updated dependencies [a55eca6]
- Updated dependencies [a55eca6]
  - @simbo/release-tag@1.2.0

## 1.0.5

### Patch Changes

- @simbo/package-archive@1.0.4

## 1.0.4

### Patch Changes

- @simbo/github-repository@1.0.2

## 1.0.3

### Patch Changes

- Updated dependencies [8230927]
  - @simbo/release-tag@1.1.0
  - @simbo/package-archive@1.0.3

## 1.0.2

### Patch Changes

- Updated dependencies [df6192a]
- Updated dependencies [df6192a]
  - @simbo/clirk@3.1.0
  - @simbo/package-json@2.3.1
  - @simbo/cli-output@3.0.1
  - @simbo/exec-file@1.0.2
  - @simbo/github-repository@1.0.1
  - @simbo/graceful-exit@3.0.2
  - @simbo/package-archive@1.0.2
  - @simbo/release-tag@1.0.1
  - @simbo/user-facing-error@3.1.0
  - @simbo/zodpak@2.1.0

## 1.0.1

### Patch Changes

- 1ab56dc: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

- Updated dependencies [1ab56dc]
- Updated dependencies [1ab56dc]
- Updated dependencies [1ab56dc]
  - @simbo/github-repository@1.0.1
  - @simbo/package-archive@1.0.1
  - @simbo/release-tag@1.0.1

## 1.0.0

### Major Changes

- 4e9a630: Add package `@simbo/package-archive-cli` with the CLI
  `package-archive`, which downloads, verifies and publishes the package archive
  of a GitHub release.

  - `check <tag>` downloads the archive and `SHA256SUMS` of a published stable
    release with the GitHub CLI and verifies them with `@simbo/package-archive`.
  - `publish <tag>` also runs a dry run of `pnpm publish`, asks, and publishes
    the verified archive in an interactive terminal; private packages are not
    published, and `--access public` applies only without
    `publishConfig.access`.
  - `--repo` defaults to the GitHub repository of the `origin` remote,
    `--tag-format` to `{name}/v{version}`; `--registry` is passed to
    `pnpm publish`.

### Patch Changes

- Updated dependencies [4e9a630]
- Updated dependencies [4e9a630]
- Updated dependencies [4e9a630]
- Updated dependencies [4e9a630]
  - @simbo/github-repository@1.0.0
  - @simbo/package-archive@1.0.0
  - @simbo/release-tag@1.0.0
  - @simbo/package-json@2.3.0
  - @simbo/clirk@3.0.7
