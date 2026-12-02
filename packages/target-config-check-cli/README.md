# Target Config Check CLI

📦
[**`@simbo/target-config-check-cli`**](https://npmjs.com/package/@simbo/target-config-check-cli)

A CLI that checks whether every package of a repository is **configured for the
environment it targets** and reports each configuration that does not match.

Uses
[`@simbo/target-config-check`](https://npmjs.com/package/@simbo/target-config-check)
as a library; see its README for what is checked.

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0` and TypeScript 6 in the checked
repository.

The check reads only the files of the repository and the installed presets, so
it fits builds and pull request checks.

## Installation

Install `@simbo/target-config-check-cli` from the npm registry:

```bash
npm i [-D|-g] @simbo/target-config-check-cli
```

Alternatively, run it using `npx` or a similar tool:

```bash
npx @simbo/target-config-check-cli
```

## Usage

Run the CLI anywhere in a repository. It checks the root and all workspaces of
the monorepo, or the nearest package at or above the current working directory
if there is no monorepo:

```bash
target-config-check [--json]
```

| Option            | Description                                                             |
| ----------------- | ----------------------------------------------------------------------- |
| `--json`          | Prints the result of `targetConfigCheck()` as JSON instead of a report. |
| `--help`, `-h`    | Shows the help.                                                         |
| `--version`, `-v` | Shows the version.                                                      |

The exit code is `0` if every package matches its target, `1` if there are
findings, and `2` on errors, such as a TypeScript configuration whose `extends`
cannot be resolved.

The report lists the findings grouped by package, followed by a summary:

```text
packages/app
  tsconfig.json · must extend @simbo/tsconfig/universal (found @simbo/tsconfig/browser)
  package.json · `sideEffects` must be declared for the universal target

✖ 2 findings in 1 package of 12 checked.
```

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
