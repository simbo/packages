# Package Utilities

📦 [**`@simbo/package-json`**](https://npmjs.com/package/@simbo/package-json)

A set of utilities for working with package.json files.

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`.

## Installation

Install `@simbo/package-json` from the npm registry:

```bash
npm i [-D] @simbo/package-json
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_package-json/).

```ts
import {
  readPackageJson,
  updatePackageJson,
  writePackageJson,
} from '@simbo/package-json';

// read ./package.json, or the package.json in or at a given path
const packageJson = await readPackageJson('/path/to/package');

// write a package.json, keeping the indentation of an existing file
await writePackageJson('/path/to/package', {
  name: 'my-package',
  version: '1.0.0',
});

// change an existing package.json in place and sort its keys
await updatePackageJson(
  '/path/to/package',
  packageJson => {
    packageJson.version = '1.1.0';
    delete packageJson.private;
  },
  { sort: true },
);
```

- `readPackageJson()` reads with
  [`read-pkg`](https://github.com/sindresorhus/read-pkg) and returns the content
  without normalization.
- `writePackageJson()` writes with
  [`write-package`](https://github.com/sindresorhus/write-package): atomically,
  creating missing directories, keeping the indentation and trailing newline of
  an existing file, and with two spaces for new files unless `indent` is set.
  Empty dependency objects are removed and dependencies are sorted.
- `updatePackageJson()` reads an existing file, lets the updater change the
  object in place or return a new one, and writes it like `writePackageJson()`.
- `sortPackageJson()` returns a sorted copy with
  [`sort-package-json`](https://github.com/keithamus/sort-package-json).
  Top-level keys follow the order of the `@simbo` packages (`name`,
  `description`, `version`, …, `scripts`, `peerDependencies`, `dependencies`,
  `devDependencies`), unless `sortOrder` is set. Scripts are grouped by colons
  with the main script first, such as `build`, `build:prod`, `test`.
- With `sort: true`, `writePackageJson()` and `updatePackageJson()` sort before
  writing.

All functions reject with an `Error` whose message starts with
`Failed to read package.json:` or `Failed to write package.json:` and whose
`cause` is the original error. Errors of the updater are passed through.

### Archive Name

`getPackageArchiveName()` returns the file name that `pnpm pack` gives the
archive of a package version: a scope loses its `@` and its `/` becomes `-`, and
the version follows without build metadata.

The name follows pnpm, not npm. Both name archives alike, except for versions
with build metadata: `pnpm pack` drops it, from the file name and from the
version in the archive; `npm pack` keeps it.

| Package       | Version       | `pnpm pack`, `getPackageArchiveName()` | `npm pack`             |
| ------------- | ------------- | -------------------------------------- | ---------------------- |
| `@scope/name` | `1.2.3`       | `scope-name-1.2.3.tgz`                 | `scope-name-1.2.3.tgz` |
| `name`        | `1.2.3-rc.1`  | `name-1.2.3-rc.1.tgz`                  | `name-1.2.3-rc.1.tgz`  |
| `name`        | `1.2.3+sha.5` | `name-1.2.3.tgz`                       | `name-1.2.3+sha.5.tgz` |

```ts
import { getPackageArchiveName, readPackageJson } from '@simbo/package-json';

getPackageArchiveName({ name: '@scope/name', version: '1.2.3' });
// 'scope-name-1.2.3.tgz'

getPackageArchiveName(await readPackageJson());
```

It throws a `TypeError` if `name` or `version` is not a non-empty string, and
checks neither npm name rules nor SemVer.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2025/)
