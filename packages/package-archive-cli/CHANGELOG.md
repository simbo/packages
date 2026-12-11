# @simbo/package-archive-cli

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
