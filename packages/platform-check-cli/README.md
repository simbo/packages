# Platform Check CLI

📦
[**`@simbo/platform-check-cli`**](https://npmjs.com/package/@simbo/platform-check-cli)

A CLI that checks whether a repository's **Node.js and ECMAScript platform
targets are still current** and reports what to raise, lower or update.

Uses [`@simbo/platform-check`](https://npmjs.com/package/@simbo/platform-check)
as a library; see its README for what is checked.

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`. The checked repository must have
`typescript` 6 and the data packages that it needs as devDependencies of its
root: `@mdn/browser-compat-data` 8 for checked TypeScript settings, and
`web-features` 3 in addition for `browser` and `universal` environments. The CLI
loads them from there, so that the repository's own dependency updates keep the
data current. A missing package or a version outside these majors fails the
check and says what to install.

The check fetches data from GitHub and the npm registry. Run it on demand or on
a schedule, not as part of builds or pull request checks.

## Installation

Install `@simbo/platform-check-cli` from the npm registry:

```bash
npm i [-D|-g] @simbo/platform-check-cli
```

Alternatively, run it using `npx` or a similar tool:

```bash
npx @simbo/platform-check-cli
```

## Usage

Run the CLI anywhere in a repository. It checks from the monorepo root, or from
the nearest package at or above the current working directory if there is no
monorepo:

```bash
platform-check [--config=<FILE>] [--json]
```

| Option            | Description                                                         |
| ----------------- | ------------------------------------------------------------------- |
| `--config`, `-c`  | A custom path to a YAML configuration file.                         |
| `--json`          | Prints the result of `platformCheck()` as JSON instead of a report. |
| `--help`, `-h`    | Shows the help.                                                     |
| `--version`, `-v` | Shows the version.                                                  |

The exit code is `0` if everything is current, `1` if there are findings, and
`2` on errors, such as when data cannot be fetched.

The report shows the supported Node.js release lines, the expected TypeScript
settings per environment, default presets that nothing resolves and the data
packages, followed by the findings grouped by message:

```text
Node.js  maintained 22, 24, 26 · dropped 22 · Active LTS 26 · lowest supported 24.15.0
node  target ES2025 · lib ES2025 · JSON modules yes
browser  target ES2024 · lib ES2022 + es2023.array, es2023.intl, es2024.collection, … · JSON modules no
Data  web-features 3.48.0 · @mdn/browser-compat-data 8.1.11 · caniuse-lite 1.0.30001826 (1.0.30001829 available)

✖ 1 finding:
  lower lib provides APIs that not all supported environments have: es2025.collection
    sites/app/tsconfig.json
```

### Configuration File

Create `platform-check.config.yml` (or `.yaml`) in the root of the repository,
or provide a custom one using `--config=<FILE>`. It accepts the options of
[`platformCheck()`](https://simbo.de/packages/functions/_simbo_platform-check.platformCheck/)
except `workingDir`, `date`, `fetch` and `dependencies`:

```yaml
droppedNodeLines:
  - major: 22
    reason: Dropped a few months before its end of life.
presets:
  - config: '@simbo/tsconfig/node'
    platform: node
  - config: '@simbo/tsconfig/browser'
    platform: browser
libExceptions:
  - workspace: sites/app
    libs: [ES2025.Collection]
    reason: Polyfilled with core-js.
```

The CLI loads the file with
[`loadConfig()`](https://github.com/simbo/packages/tree/main/packages/platform-check#loading-the-configuration)
of `@simbo/platform-check`, so other tools can read the same file.

Without a configuration file, the CLI checks the `node`, `browser` and
`universal` presets of
[`@simbo/tsconfig`](https://npmjs.com/package/@simbo/tsconfig), all workspaces
and `.nvmrc`. The presets resolve from the root, else from a workspace that
depends on `@simbo/tsconfig`; without one, the report lists them as skipped.
Other presets in the configuration file must resolve.

`.nvmrc` follows the Active LTS release line. If `droppedNodeLines` drops it, it
follows the highest supported line with LTS status instead.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
