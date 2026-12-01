# Platform Check

📦
[**`@simbo/platform-check`**](https://npmjs.com/package/@simbo/platform-check)

A utility library that checks whether a repository's **Node.js and ECMAScript
platform targets are still current**: `engines`, `@types/node` and `.nvmrc`
against the Node.js release schedule, and `lib`, `target` and
`resolveJsonModule` of TypeScript configurations against what the supported
environments provide.

See
[@simbo/platform-check-cli](https://npmjs.com/package/@simbo/platform-check-cli)
for the corresponding CLI.

## Features

- Follows the release lines that Node.js maintains, from the
  [Node.js release schedule](https://github.com/nodejs/Release)

- Derives the TypeScript sub-libs, the `target` and JSON module support of
  Node.js from
  [MDN browser-compat-data](https://github.com/mdn/browser-compat-data) and of
  browsers from [web-features](https://github.com/web-platform-dx/web-features)
  (Baseline Widely Available)

- Checks shared TypeScript presets and the configurations of every workspace,
  private ones included

- Reports whether a setting can be raised or must be lowered

- Reports outdated data packages: its own and those of Browserslist

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0` and TypeScript 6 as a peer dependency.

The check fetches data from GitHub and the npm registry. Run it on demand or on
a schedule, not as part of builds or pull request checks: the data changes over
time.

## Installation

Install `@simbo/platform-check` from the npm registry:

```bash
npm i [-D] @simbo/platform-check
```

## Usage

[`platformCheck()`](https://simbo.de/packages/functions/_simbo_platform-check.platformCheck/)
returns all findings; no findings mean that everything is current.

```ts
import { platformCheck } from '@simbo/platform-check';

const { findings } = await platformCheck({
  droppedNodeLines: [{ major: 22, reason: 'Dropped before its end of life.' }],
});

for (const { subject, message, change } of findings) {
  console.log(`${subject}: ${message} (${change})`);
}
```

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_platform-check/).

### What Is Checked

The environments follow from each `package.json`, like in
[`@simbo/tsconfig`](https://npmjs.com/package/@simbo/tsconfig): `engines.node`
alone is `node`, `browserslist` alone is `browser`, both are `universal`.

| Check                 | Expected                                                                              |
| --------------------- | ------------------------------------------------------------------------------------- |
| `engines`             | `engines.node` of every manifest covers exactly the maintained Node.js release lines. |
| `types-node`          | The `@types/node` major is the lowest maintained release line.                        |
| `nvmrc`               | `.nvmrc` holds a version of the Active LTS release line.                              |
| `lib`                 | The ECMAScript sub-libs whose APIs all supported environments have.                   |
| `target`              | The highest ECMAScript version whose syntax all supported environments support.       |
| `resolve-json-module` | Enabled where all supported environments support standard JSON modules.               |
| `mapping`             | The mapping covers every ECMAScript sub-lib and `target` of the installed TypeScript. |
| `data`                | No data package is older than `maxDataAge` days while a newer version exists.         |

Node.js support means the lowest version of the `engines.node` ranges, without
flags or partial implementations. Browser support means
[Baseline Widely Available](https://web.dev/baseline). `universal` requires
both.

Presets are compared in both directions. Workspaces report only settings that
are ahead of their environment, since raising them is the job of the presets. An
`engines` range may have an open upper bound; its minimum patch version is not
checked.

### Options

| Option             | Default                                             | Description                                                                        |
| ------------------ | --------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `workingDir`       | `process.cwd()`                                     | A directory inside the repository; the check runs from the monorepo root.          |
| `date`             | `new Date()`                                        | The date to check against.                                                         |
| `nvmrc`            | `'.nvmrc'`                                          | The `.nvmrc` path relative to the root, or `false`; a missing file is not checked. |
| `droppedNodeLines` | `[]`                                                | Maintained release lines that are deliberately not supported, with a reason.       |
| `presets`          | `node`, `browser`, `universal` of `@simbo/tsconfig` | Shared configurations with their environment, as paths or package specifiers.      |
| `workspaces`       | `true`                                              | Whether to check `tsconfig.json` and `tsconfig.build.json` of every workspace.     |
| `libExceptions`    | `[]`                                                | Libs that a workspace may provide beyond its environment, such as for polyfills.   |
| `maxDataAge`       | `60`                                                | Days after which an outdated data package is a finding.                            |
| `fetch`            | `globalThis.fetch`                                  | The function to fetch the release schedule and registry data.                      |

### Mapping

TypeScript groups APIs into sub-libs such as `ES2024.Promise`. The package maps
each sub-lib from ES2022 on to the
[browser-compat-data](https://github.com/mdn/browser-compat-data) keys of its
APIs, and each ECMAScript version to the keys of the syntax that `target`
transpiles or rejects. Sub-libs and syntax of older versions are assumed to be
supported. When TypeScript adds a sub-lib or version, the `mapping` check
reports it until a new version of this package covers it.

## Related Packages

- [`@simbo/platform-check-cli`](https://npmjs.com/package/@simbo/platform-check-cli)
- [`@simbo/tsconfig`](https://npmjs.com/package/@simbo/tsconfig)
- [`@simbo/browserslist-config`](https://npmjs.com/package/@simbo/browserslist-config)

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
