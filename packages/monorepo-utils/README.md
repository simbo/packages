# Monorepo Utilities

📦
[**`@simbo/monorepo-utils`**](https://npmjs.com/package/@simbo/monorepo-utils)

A set of utilities for inspecting and working with **monorepo workspaces**.

Includes functions for finding the root of a monorepo or a single package,
finding and reading its packages, and resolving workspace paths.

## Features

- Find the root of a monorepo from any directory inside it, also in Git
  worktrees

- Find the root of a monorepo or, outside of one, the nearest package

- Find or read the packages of a monorepo or a single package in one call,
  optionally with the root package: the workspaces that the package manager
  knows, not every `package.json` in the repository

- Detect workspaces with
  [`@manypkg/get-packages`](https://github.com/Thinkmill/manypkg), which
  supports npm, pnpm, Yarn, Bun, Lerna, and Rush

- Validate and parse workspaces' `package.json` files

- Read only the `package.json` of each package, for packages without version,
  description, or README

- Extract metadata such as name, version, description, and the README title as
  plain text

- Read packages concurrently with a configurable limit, and report every package
  that fails

- Fully typed with TypeScript

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`.

## Installation

Install `@simbo/monorepo-utils` from the npm registry:

```bash
npm i [-D] @simbo/monorepo-utils
```

## Related Packages

- [`@simbo/monorepo-packages-list`](https://npmjs.com/package/@simbo/monorepo-packages-list)
- [`@simbo/monorepo-packages-list-cli`](https://npmjs.com/package/@simbo/monorepo-packages-list-cli)

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_monorepo-utils/).

### Examples

#### Find the Monorepo Root

Find the root of the monorepo that contains the current working directory.

Returns the absolute path, or `undefined` if no monorepo contains the directory.

```ts
import { findMonorepoRoot } from '@simbo/monorepo-utils';

const root = await findMonorepoRoot();
```

#### Find the Package Root

Find the root of the monorepo that contains the current working directory, or
else the nearest package at or above it, found by
[`@simbo/find-up-package`](https://npmjs.com/package/@simbo/find-up-package).

Returns the absolute `path` and whether it is a `monorepo` root, or `undefined`
if no monorepo and no package contains the directory.

```ts
import { findPackageRoot } from '@simbo/monorepo-utils';

const root = await findPackageRoot({ workingDir: 'packages/a/src' });
// { path: '/path/to/repo', monorepo: true }
```

#### Find the Package Paths

Find the packages of the repository that contains the current working directory,
without reading them. The directories are not scanned for `package.json` files:

- In a monorepo, the packages are the workspaces from its configuration, as
  described in [Workspace Detection](#workspace-detection), sorted by path. With
  `includeRoot`, the root package comes first. A root that is also a workspace
  is listed once.
- Outside of a monorepo, the package is the nearest `package.json` at or above
  the directory, found by
  [`@simbo/find-up-package`](https://npmjs.com/package/@simbo/find-up-package),
  whatever `includeRoot` says.

Returns the root as by `findPackageRoot()` and the `relativePath`,
`absolutePath`, and `isRoot` of each package, or `undefined` if no monorepo and
no package contains the directory. The `relativePath` of the root is an empty
string.

With `requireMonorepo`, it rejects with `No monorepo found from <directory>.`
outside of a monorepo instead, and the result is never `undefined`.

```ts
import { findPackagePaths } from '@simbo/monorepo-utils';

const result = await findPackagePaths({ includeRoot: true });
// {
//   path: '/path/to/repo',
//   monorepo: true,
//   packages: [
//     { relativePath: '', absolutePath: '/path/to/repo', isRoot: true },
//     { relativePath: 'packages/a', absolutePath: '/path/to/repo/packages/a', isRoot: false },
//   ],
// }
```

#### Read the Packages

Concurrently read the packages of `findPackagePaths()`, in the same order and
for monorepos and single packages alike.

Returns the root and a [`WorkspaceMetadata`] object with `isRoot` for each
package, or `undefined` if no monorepo and no package contains the directory. If
packages cannot be read, it rejects with an error that names every one of them.
With `requireMonorepo`, it rejects outside of a monorepo before reading
anything.

```ts
import { readPackages } from '@simbo/monorepo-utils';

const result = await readPackages({ includeRoot: true, concurrency: 4 });
const publicPackages = result?.packages.filter(pkg => !pkg.private) ?? [];

const { packages: workspaces } = await readPackages({ requireMonorepo: true });
```

#### Read the Package Manifests

Concurrently read only the `package.json` of the packages of
`findPackagePaths()`, with the same options and order as `readPackages()`.

Unlike `readPackages()`, it requires only a `name`: packages without `version`,
`description`, or README are read, too. Returns the root and a
[`PackageManifest`] object for each package, with `version` as `undefined` if
the manifest has none, or `undefined` if no monorepo and no package contains the
directory.

```ts
import { readPackageManifests } from '@simbo/monorepo-utils';

const result = await readPackageManifests({ includeRoot: true });
const pkg = result?.packages.find(({ folderName }) => folderName === 'my-pkg');
```

#### Display a Relative Path

Show a path relative to the root for display; the root itself, whose relative
path is an empty string, is shown as `.`.

```ts
import { displayPath } from '@simbo/monorepo-utils';

displayPath(''); // '.'
displayPath('packages/a'); // 'packages/a'
```

#### Get Metadata for a Workspace Path

Get the [`WorkspaceMetadata`] for a workspace path.

```ts
import { getWorkspaceMetadata } from '@simbo/monorepo-utils';

const metadata = await getWorkspaceMetadata('my-workspace');
```

#### Get Package Path by Name

Get the path of a workspace by its package name.

```ts
import { getPackagePathByName } from '@simbo/monorepo-utils';

const packagePath = await getPackagePathByName('my-package');
```

### Workspace Detection

`workingDir` can be any directory inside the monorepo. The root is searched from
there upward. A directory is a monorepo root if it has one of these:

| Package manager | Configuration                                                  |
| --------------- | -------------------------------------------------------------- |
| pnpm            | `pnpm-workspace.yaml` and `package.json`                       |
| npm             | `workspaces` in `package.json` and a `package-lock.json`       |
| Yarn            | `workspaces` in `package.json` and a `yarn.lock`               |
| Bun             | `workspaces` in `package.json` and a `bun.lock` or `bun.lockb` |
| Lerna           | `lerna.json` and `package.json`                                |
| Rush            | `rush.json`                                                    |

npm, Yarn, and Bun workspaces are not found without their lockfile. Workspace
patterns are matched without `.gitignore` and skip directories that start with a
dot.

## Migrating from 4.x

- `readWorkspaces()` is removed. Use
  `readPackages({ workingDir, requireMonorepo: true })`: its `packages` hold the
  same workspaces in the same order, each with `isRoot`, and it rejects outside
  of a monorepo with the same message. Without `requireMonorepo`, it reads the
  nearest package outside of a monorepo instead. The error message for packages
  that cannot be read starts with `Failed to read package` instead of
  `Failed to read workspace`.
- `getWorkspacePaths()` is removed. Use
  `findPackagePaths({ workingDir, requireMonorepo: true })`: its `packages` hold
  the `relativePath` and the `absolutePath` of each workspace.
- The types `ReadWorkspacesOptions` and `GetWorkspacePathsOptions` are removed.
  Use `ReadPackagesOptions` and `FindPackagePathsOptions`.
- Error messages of `getWorkspaceMetadata()` name the root as `.` instead of an
  empty path.

## Migrating from 3.x

- `getWorkspacePatterns()` is removed. The patterns are read internally.
- `getWorkspacePaths()` no longer accepts `patterns`.
- `getPackagePathByName()` no longer accepts `concurrency` and `failOnError`. It
  rejects if any workspace manifest cannot be read.
- A monorepo is detected as described in
  [Workspace Detection](#workspace-detection). Before, `workspaces` in
  `package.json` or `pnpm-workspace.yaml` was enough. Add the lockfile, and for
  pnpm a root `package.json`, if your monorepo is no longer found.
- Workspaces in directories listed in `.gitignore` are now included, and
  workspaces in directories that start with a dot are no longer included.
- `workingDir` no longer has to be the root: the root is searched upward from
  it. Paths are relative to the root.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2025/)

[`WorkspaceMetadata`]:
  https://simbo.de/packages/interfaces/_simbo_monorepo-utils.WorkspaceMetadata/
[`PackageManifest`]:
  https://simbo.de/packages/interfaces/_simbo_monorepo-utils.PackageManifest/
