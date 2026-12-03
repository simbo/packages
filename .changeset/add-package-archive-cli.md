---
'@simbo/package-archive-cli': major
---

Add package `@simbo/package-archive-cli` with the CLI `package-archive`, which
downloads, verifies and publishes the package archive of a GitHub release.

- `check <tag>` downloads the archive and `SHA256SUMS` of a published stable
  release with the GitHub CLI and verifies them with `@simbo/package-archive`.
- `publish <tag>` also runs a dry run of `pnpm publish`, asks, and publishes the
  verified archive in an interactive terminal; private packages are not
  published, and `--access public` applies only without `publishConfig.access`.
- `--repo` defaults to the GitHub repository of the `origin` remote,
  `--tag-format` to `{name}/v{version}`; `--registry` is passed to
  `pnpm publish`.
