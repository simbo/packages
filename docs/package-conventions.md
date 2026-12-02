# Package Conventions

Every package has the same files, scripts, and structure, so that the shared
tooling works for all of them and a new package starts from an existing one. The
steps to add a package are a runbook in
[MAINTAINING.md](../MAINTAINING.md#adding-a-package); this page describes the
result.

## Files

| File                                   | Content                                                                                                                   |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `package.json`                         | Name, description, environment, `exports`, `files`, the shared scripts.                                                   |
| `turbo.json`                           | `"extends": ["//"]` and exactly one [layer tag](architecture.md#package-layers).                                          |
| `tsconfig.json`, `tsconfig.build.json` | The `@simbo/tsconfig` preset of the [target](supported-environments.md#targets); `tsconfig.build.json` only with a build. |
| `eslint.config.ts`, `vitest.config.ts` | The configurations for the target.                                                                                        |
| `src/`                                 | The sources with their tests.                                                                                             |
| `tests/`                               | Optional: tests of combined behavior and test helpers.                                                                    |
| `dist/`                                | The build output; ignored by Git.                                                                                         |
| `README.md`                            | Usage of the package, structured like the other packages.                                                                 |
| `LICENSE.md`                           | MIT with the year the package was created.                                                                                |
| `CHANGELOG.md`                         | Written by the release, never by hand.                                                                                    |

A package without a build, such as a JSON configuration, has neither
`tsconfig.build.json` nor `dist/`.

## Scripts

Every package provides the same scripts, so that Turbo can run them across all
workspaces: `build`, `check:eslint`, `check:types`, `check:pack`, `test`,
`test:watch`, `test:ui`, `fix:eslint`, and the `clean:*` scripts. `check:pack`
runs the shared archive check `scripts/check-pack.js`.

## Package Manifest

- `version` starts at `0.0.0`, so that the first release with a major changeset
  is 1.0.0.
- `engines` and `browserslist` declare where the package runs; see
  [supported environments](supported-environments.md).
- `"type": "module"`: all packages are ES modules.
- `exports` names every entry point; `files` lists `CHANGELOG.md`, `LICENSE.md`,
  `README.md`, and the build output. The archive check fails if a file that
  `exports`, `main`, `types`, or `bin` names is missing from the archive.
- The shared configurations are `workspace:*` development dependencies.

## Sources and Types

- Types (`interface`, `type`) are declared in type files, named
  `<name>.types.ts`, or `*.interface.ts` where a package already uses them,
  never in implementation files. They can then be imported as types only.
  Decided in [0007](decisions/0007-types-in-type-files.md).
- Public functions and interfaces are documented with valid JSDoc. The
  [API reference](https://simbo.de/packages/) is generated from it.
- Node.js APIs are used asynchronously; `@simbo/eslint-config` reports sync
  APIs.

## Tests

Tests live next to the code they test, as `<name>.test.ts` in `src/`. A `tests/`
folder is only for tests of combined behavior across several modules and for
test helpers.

Tests check behavior, not the implementation. Where a package depends on real
Git or file system behavior, its tests use real repositories and files, for
example with `@simbo/git-fixture`.

## Build Output

The build writes to `dist/`, which the root `.gitignore` ignores in every
workspace. A package that has to ship its output elsewhere is an
[exception](exceptions.md) and needs an entry in the root `.gitignore`; see
[ignores](ignores.md).

## Documentation

- The `README.md` of a package follows the structure in
  [MAINTAINING.md](../MAINTAINING.md#adding-a-package): title and npm link, one
  paragraph on what the package does, optionally features, requirements,
  installation, usage, and license.
- Every package with a TypeScript API is a dependency of
  `sites/packages-typedocs`, so that the API reference documents it. A test of
  the site fails for a public package that is neither a dependency nor listed as
  undocumented.
