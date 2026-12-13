# Package Archive CLI

📦
[**`@simbo/package-archive-cli`**](https://npmjs.com/package/@simbo/package-archive-cli)

A CLI that downloads the package archive of a published GitHub release,
**verifies it against its checksum and tag**, and publishes exactly these bytes
to npm, without rebuilding or repacking.

Made for the first publish of a new package by hand, which npm trusted
publishing needs before a workflow can take over.

Uses
[`@simbo/package-archive`](https://npmjs.com/package/@simbo/package-archive) as
a library; see its README for what is verified. The repository is read from the
Git remote with
[`@simbo/github-repository`](https://npmjs.com/package/@simbo/github-repository)
and parsed with
[`@simbo/github-utils`](https://npmjs.com/package/@simbo/github-utils).

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`, the
[GitHub CLI](https://cli.github.com/) logged in to the host of the repository,
`pnpm` and `tar`.

The release must be published and stable, and have the archive and a
`SHA256SUMS` file with exactly one entry for it as assets.

## Installation

Install `@simbo/package-archive-cli` from the npm registry:

```bash
npm i [-D|-g] @simbo/package-archive-cli
```

Alternatively, run it using `npx` or a similar tool:

```bash
npx @simbo/package-archive-cli check @scope/name/v1.2.3
```

## Usage

```bash
package-archive <check|publish> <TAG> [OPTIONS]
```

| Command   | Description                                                                       |
| --------- | --------------------------------------------------------------------------------- |
| `check`   | Downloads and verifies the archive of the release; publishes nothing.             |
| `publish` | Downloads and verifies the archive, previews the publish, asks, and publishes it. |

| Option                  | Description                                                                                                                            |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `--repo <repository>`   | The GitHub repository as `[HOST/]OWNER/NAME`. Default: the GitHub repository of the `origin` remote.                                   |
| `--tag-format <format>` | The tag template of [`@simbo/release-tag`](https://npmjs.com/package/@simbo/release-tag), with `{name}`. Default: `{name}/v{version}`. |
| `--registry <url>`      | The registry passed to `pnpm publish`. Default: the registry that pnpm configures.                                                     |
| `--help`, `-h`          | Shows the help.                                                                                                                        |
| `--version`, `-v`       | Shows the version.                                                                                                                     |

Both commands:

1. parse the tag with the template; the archive name follows from the package
   name and version, such as `scope-name-1.2.3.tgz`;
2. read the release with `gh api` and require that it is published, not a draft,
   and not a prerelease;
3. download the archive and `SHA256SUMS` with `gh release download` into a new
   temporary directory, which stays for inspection;
4. verify the archive with `verifyArchive()`: its checksum, its name and
   version, and that it has no `workspace:` ranges.

`publish` then:

- refuses to run without an interactive terminal;
- verifies private packages, but does not publish them;
- previews the publish with
  `pnpm publish <archive> --access public --no-git-checks --dry-run`, which
  shows the registry that pnpm publishes to, as configured by `.npmrc` files and
  `publishConfig`; its `Skip publishing … (dry run)` warning refers to this
  preview only;
- asks `Publish <name>@<version> to <registry> for real? [y/N]`, with the
  `--registry` value without credentials or, without it,
  `the registry shown above`;
- runs `pnpm publish <archive> --access public --no-git-checks` with the
  terminal, so that login and one-time password prompts work.

`gh` and `pnpm` run in the current working directory, so its `.npmrc` applies.
`--registry` is passed to both `pnpm publish` calls. `--access public` is only
passed if the archive manifest sets no `publishConfig.access`, so that a new
scoped package is public by default and an explicit `restricted` wins.

The exit code is `0` when the archive is verified, and published or not to be
published, and `2` on errors.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
