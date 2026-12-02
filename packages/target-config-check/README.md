# Target Config Check

📦
[**`@simbo/target-config-check`**](https://npmjs.com/package/@simbo/target-config-check)

A utility library that checks whether every package of a repository is
**configured for the environment it targets**: Node.js, browsers, or both. It
compares the TypeScript, ESLint, Vitest, Browserslist and bundler settings of
each package with the shared `@simbo` presets for its target.

See
[@simbo/target-config-check-cli](https://npmjs.com/package/@simbo/target-config-check-cli)
for the corresponding CLI.

## Features

- Derives the target of each package from its `package.json`

- Checks the root and all workspaces of a monorepo, private ones included, or
  the nearest package at or above the working directory

- Follows the `extends` chain of TypeScript configurations as TypeScript
  resolves it, so presets based on a target preset, such as `vite` and `vue`,
  are accepted without a list

- Reads ESLint and Vitest configurations as syntax trees, following renamed and
  namespace imports and ignoring comments

- Deterministic: reads only the files of the repository and the installed
  presets, no network and no current date, so it fits pull request checks

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0` and TypeScript 6 as a peer dependency.

The checked packages use the shared presets
[`@simbo/tsconfig`](https://npmjs.com/package/@simbo/tsconfig),
[`@simbo/eslint-config`](https://npmjs.com/package/@simbo/eslint-config) and
[`@simbo/browserslist-config`](https://npmjs.com/package/@simbo/browserslist-config).
The check resolves the presets from each package directory, so they must be
installed.

## Installation

Install `@simbo/target-config-check` from the npm registry:

```bash
npm i [-D] @simbo/target-config-check
```

## Usage

[`targetConfigCheck()`](https://simbo.de/packages/functions/_simbo_target-config-check.targetConfigCheck/)
returns the checked packages and all findings; no findings mean that every
package matches its target.

```ts
import { targetConfigCheck } from '@simbo/target-config-check';

const { findings } = await targetConfigCheck();

for (const { workspace, file, message } of findings) {
  console.log(`${workspace}/${file}: ${message}`);
}
```

`checkPackage()` checks a single package directory, and `getTarget()` derives
the target from a parsed `package.json`.

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_target-config-check/).

### Targets

The target follows from `package.json`:

| Declares                       | Target      |
| ------------------------------ | ----------- |
| `engines.node`                 | `node`      |
| `browserslist`                 | `browser`   |
| `engines.node`, `browserslist` | `universal` |

A public package that declares neither is a finding. A private package that
declares neither is skipped.

### What Is Checked

A configuration file that a package does not have is not checked.

| Rule           | File                                                     | Expected                                                                                                                                                                                                   |
| -------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tsconfig`     | `tsconfig.json`, `tsconfig.build.json`                   | The `extends` chain contains `@simbo/tsconfig/<target>` and no preset of another target. `browser` packages may extend a preset based on it, such as `vite` or `vue`.                                      |
| `eslint`       | `eslint.config.{js,mjs,cjs,ts,mts,cts}`, the first found | It uses the `<target>` configurations of `@simbo/eslint-config` or its sub-paths, such as `configs.node` or `unicornConfigs.node`, and no others.                                                          |
| `vitest`       | `vitest.config.*`, else `vite.config.*`, the first found | `node` and `universal` packages set `environment: 'node'` in every `test` object, including inline projects. The environment of `browser` packages is not checked.                                         |
| `browserslist` | `package.json`, `.browserslistrc`, `browserslist`        | `browserslist` in `package.json` is an array that starts with `extends @simbo/browserslist-config`, or a sub-path that the package exports. There is no separate file.                                     |
| `side-effects` | `package.json`                                           | Every public package declares `sideEffects`, as bundlers also process packages that run in Node.js: `false`, or a list such as `["*.css"]` or `["./dist/cli.js"]` for the files that run code when loaded. |
| `target`       | `package.json`                                           | A public package declares `engines.node`, `browserslist`, or both.                                                                                                                                         |

### Errors

The check throws a `TargetConfigFileError` with the `path` of the file if a
package has no `package.json`, if a manifest is not a JSON object, if a
TypeScript configuration is invalid or its `extends` cannot be resolved, or if
an ESLint or Vitest configuration has syntax errors. Invalid options throw an
error named `ZodValidationError`, created by
[`@simbo/zodpak`](https://npmjs.com/package/@simbo/zodpak).

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
