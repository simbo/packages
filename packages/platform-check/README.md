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

Requires Node.js `^24.15.0 || >=26.0.0`. TypeScript 6 and the data packages are
optional peer dependencies that belong to the repository that keeps them
current. The check always loads TypeScript, and only the data packages it needs:

- `@mdn/browser-compat-data` 8 for the TypeScript settings of any environment,
  since it also has the Node.js support data.
- `web-features` 3 in addition for `browser` and `universal` environments.
- Neither if no preset resolves and workspaces are not checked.

Install them alongside the library, or load all of them from the checked
repository with `dependencies: 'repository'` (see [Bundling](#bundling)). A
Node.js-only repository that depends on `@simbo/tsconfig` limits `presets` to
the Node.js preset, since the default presets for `browser` and `universal`
resolve as well.

The check fetches data from GitHub and the npm registry. Run it on demand or on
a schedule, not as part of builds or pull request checks: the data changes over
time.

## Installation

Install `@simbo/platform-check` from the npm registry:

```bash
npm i [-D] @simbo/platform-check typescript@6 @mdn/browser-compat-data@8 [web-features@3]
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

| Check                 | Expected                                                                                              |
| --------------------- | ----------------------------------------------------------------------------------------------------- |
| `engines`             | `engines.node` of every manifest covers exactly the maintained Node.js release lines.                 |
| `types-node`          | The `@types/node` major is the lowest maintained release line.                                        |
| `nvmrc`               | `.nvmrc` holds a version of the Active LTS release line, or of the highest supported LTS line.        |
| `lib`                 | The ECMAScript sub-libs whose APIs all supported environments have.                                   |
| `target`              | The highest ECMAScript version whose syntax all supported environments support.                       |
| `resolve-json-module` | Enabled where all supported environments support standard JSON modules.                               |
| `mapping`             | The mapping covers the installed TypeScript, and the data knows every key of the mapping.             |
| `config`              | `droppedNodeLines` names only maintained release lines, `libExceptions` only existing workspaces.     |
| `data`                | Data packages are not older than `maxDataAge` days while a newer version exists, in or outside range. |

Node.js support means the lowest minimum version of all `engines.node` ranges,
without flags or partial implementations; presets serve the lowest supported
version of the repository. Browser support means
[Baseline Widely Available](https://web.dev/baseline) on the date of the check:
30 months after a feature became Baseline Newly Available. Every workspace with
`browserslist` counts as targeting Baseline Widely Available, as
[`@simbo/browserslist-config`](https://npmjs.com/package/@simbo/browserslist-config)
does; the query itself is not evaluated. `universal` requires both. Features
without data count as unsupported and are reported as `mapping` findings.

Presets are compared in both directions. Workspaces report only settings that
are ahead of their environment, since raising them is the job of the presets.
For workspaces, the check reads `tsconfig.json` and `tsconfig.build.json` and
follows their project references. Solution files that only reference other
configurations are not compared themselves. In browser workspaces,
configurations with `node` in `types`, such as the one for `vite.config.ts`, are
compared with Node.js. Only ECMAScript libs are compared; `DOM`, `WebWorker` and
similar libs are not checked.

`.nvmrc` follows the Active LTS release line unless `droppedNodeLines` drops it,
such as for a repository that targets an older runtime. Then it follows the
highest supported line with LTS status, Active or Maintenance. Without an Active
LTS line or without such a line, `.nvmrc` is not checked.

Presets given as package specifiers resolve from the repository root, else from
the first workspace that resolves them, such as when only the workspaces depend
on `@simbo/tsconfig`. Paths resolve from the root, with or without `.json`. A
preset does not resolve if its file or package is missing; a package without the
configuration fails the check. The default presets, also when a configuration
file fills them in, are skipped if nothing resolves them and are listed in
`skippedPresets` of the result; other presets must resolve.

An `engines` range may have an open upper bound; its minimum patch version is
not checked. `@types/node` specifiers with a protocol, such as `catalog:` or
`workspace:`, are skipped.

Data packages are compared with the newest version within the range of the
package that depends on them, which a lockfile update installs. A newer major
outside that range is reported for the dependent, such as this package for
`web-features` or `browserslist` for `caniuse-lite`.

### API

Besides
[`platformCheck()`](https://simbo.de/packages/functions/_simbo_platform-check.platformCheck/),
the package exports `loadConfig()`, `configSchema` and `validateConfig()` for
configuration files (see below), `optionsSchema`, `validateOptions()` and
`DEFAULT_PRESETS` for other configuration sources, `resolveRoot()` for the root
that the check runs from, `formatLibs()`, `formatTarget()` and `groupFindings()`
for reports, the errors `MissingDependencyError` and
`UnsupportedDependencyError`, and the types. The result contains the installed
TypeScript version, the directory it was loaded from and the ECMAScript sub-libs
it knows, so reports need nothing else.

`resolveRoot({ workingDir })` returns the monorepo root, else the nearest
package at or above `workingDir`, with `monorepo` telling which; `undefined`
without a package. `groupFindings()` groups findings with the same check, change
and message, keeping their subjects in order.

### Bundling

TypeScript decides which ECMAScript libs exist, and `web-features` and
`@mdn/browser-compat-data` decide what is Baseline Widely Available. The library
loads them on use, never by a static import, so that a bundler, such as for a
GitHub Action, does not include them. With `dependencies: 'repository'`, the
check loads them from the repository root instead of from the library:

```ts
const result = await platformCheck({
  workingDir: rootPath,
  dependencies: 'repository',
});
```

The results then match those of the CLI in that repository, and its own
dependency updates keep the data current; data findings name the repository as
the dependent. The repository root must depend on `typescript` 6 and the data
packages that its environments need (see [Requirements](#requirements)). A
missing package throws a `MissingDependencyError`, a version outside the
supported majors an `UnsupportedDependencyError`; both have `packageName`,
`range` and `directory` and say what to install. A missing data package also has
`purpose`, such as `browser targets`.

### Options

| Option             | Default                                             | Description                                                                                                                      |
| ------------------ | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `workingDir`       | `process.cwd()`                                     | A directory inside the repository; the check runs from the monorepo root, or from the nearest package without a monorepo.        |
| `date`             | `new Date()`                                        | The date to check against.                                                                                                       |
| `nvmrc`            | `'.nvmrc'`                                          | The `.nvmrc` path relative to the root, or `false`; a missing file is not checked.                                               |
| `droppedNodeLines` | `[]`                                                | Maintained release lines that are deliberately not supported, with a reason.                                                     |
| `presets`          | `node`, `browser`, `universal` of `@simbo/tsconfig` | Shared configurations with their environment, as paths or package specifiers; default presets that nothing resolves are skipped. |
| `workspaces`       | `true`                                              | Whether to check `tsconfig.json` and `tsconfig.build.json` of every workspace.                                                   |
| `libExceptions`    | `[]`                                                | Libs that a workspace may provide beyond its environment, such as for polyfills.                                                 |
| `maxDataAge`       | `60`                                                | Days after which an outdated data package is a finding.                                                                          |
| `fetch`            | `globalThis.fetch`                                  | The function to fetch the release schedule and registry data.                                                                    |
| `dependencies`     | `'own'`                                             | Where TypeScript and the data packages come from: `'own'` from the library, `'repository'` from the repository root.             |

### Loading the Configuration

[`loadConfig()`](https://simbo.de/packages/functions/_simbo_platform-check.loadConfig/)
loads the YAML configuration file that
[`@simbo/platform-check-cli`](https://npmjs.com/package/@simbo/platform-check-cli)
uses, so that other tools, such as a GitHub Action, can read the same file:

```ts
import { loadConfig, platformCheck } from '@simbo/platform-check';

const { config, path } = await loadConfig({ cwd: rootPath });
const result = await platformCheck({ ...config, workingDir: rootPath });
```

It searches `platform-check.config.yml` and then `platform-check.config.yaml` in
`cwd` (default: `process.cwd()`), or loads `file` relative to `cwd`. The file
may contain all options except `workingDir`, `date`, `fetch` and `dependencies`
(`configSchema`). It returns the validated configuration with defaults and the
path of the file relative to `cwd`, such as `./platform-check.config.yml`.
Without a configuration file, it returns the defaults and `path` is `undefined`;
a file without options, such as one with only comments, also yields the
defaults.

It throws a `ConfigError` from
[`@simbo/yaml-config`](https://npmjs.com/package/@simbo/yaml-config) with the
`path` of the file if `file` is not a `.yml` or `.yaml` file or does not exist,
or if the file cannot be read, parsed or validated; the error from reading,
parsing or validation is the `cause`.

### Mapping

TypeScript groups APIs into sub-libs such as `ES2024.Promise`. The package maps
each sub-lib from ES2022 on to the
[browser-compat-data](https://github.com/mdn/browser-compat-data) keys of its
APIs, and each ECMAScript version to the keys of the syntax that `target`
transpiles or rejects. Sub-libs and syntax of older versions are assumed to be
supported. When TypeScript adds a sub-lib or version, or when updated data no
longer knows a key, the `mapping` check reports it until a new version of this
package covers it.

## Related Packages

- [`@simbo/platform-check-cli`](https://npmjs.com/package/@simbo/platform-check-cli)
- [`@simbo/tsconfig`](https://npmjs.com/package/@simbo/tsconfig)
- [`@simbo/browserslist-config`](https://npmjs.com/package/@simbo/browserslist-config)

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
