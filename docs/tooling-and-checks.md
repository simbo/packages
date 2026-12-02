# Tooling and Checks

The repository checks formatting, linting, types, spelling, package archives,
layers, targets, and tests, with the shared `@simbo` configurations wherever a
tool has one. `pnpm run preflight` runs all of them in one go, and the Checks
workflow runs the same tasks for every pull request and every push to `main`.

## Toolset

| Purpose                 | Tools                                                                                  |
| ----------------------- | -------------------------------------------------------------------------------------- |
| Workspaces and tasks    | [pnpm](https://pnpm.io/), [Turborepo](https://turbo.build/)                            |
| Releases and changelogs | [Changesets](https://github.com/changesets/changesets#readme)                          |
| Commit messages         | [Commitlint](https://commitlint.js.org/) with `@simbo/commitlint-config`, run by Husky |
| Formatting              | [Prettier](https://prettier.io/) with `@simbo/prettier-config`                         |
| Linting                 | [ESLint](https://eslint.org/) with `@simbo/eslint-config`                              |
| Types                   | [TypeScript](https://www.typescriptlang.org/) with `@simbo/tsconfig`                   |
| Spelling                | [CSpell](https://cspell.org/) with `@simbo/cspell-config`                              |
| Tests and coverage      | [Vitest](https://vitest.dev/)                                                          |
| API reference           | [TypeDoc](https://typedoc.org/), in `sites/packages-typedocs`                          |

## Checks

| Check      | Command            | Runs on                          | What it does                                                                    |
| ---------- | ------------------ | -------------------------------- | ------------------------------------------------------------------------------- |
| Format     | `check:format`     | the whole repository, from root  | Prettier in check mode; `fix:format` writes the changes.                        |
| ESLint     | `check:eslint`     | every workspace and the root     | Lints with zero warnings allowed; `fix:eslint` fixes what it can.               |
| Types      | `check:types`      | every workspace and the root     | `tsc --noEmit`.                                                                 |
| Spelling   | `check:spelling`   | Markdown and text files          | CSpell; see [MAINTAINING.md](../MAINTAINING.md#spelling-findings) for findings. |
| Archives   | `check:pack`       | every workspace, after the build | Packs the workspace as the release does and checks the archive.                 |
| Boundaries | `check:boundaries` | all workspaces                   | Enforces the [package layers](architecture.md#package-layers).                  |
| Targets    | `check:targets`    | all public workspaces            | Enforces the [presets of the target](supported-environments.md#targets).        |
| Tests      | `test`             | all workspaces and `scripts/`    | Vitest with coverage, as one run from the root.                                 |

The archive check (`scripts/check-pack.js`) packs a package with `pnpm pack`, as
the release does, and fails if the packed manifest has workspace ranges or if a
file that `exports`, `main`, `types`, or `bin` names, or the declaration file of
an exported JavaScript file, is missing from the archive.

Vitest clears mock call history before each test. Coverage includes all source
files selected by `coverage.include`, including untested files.

## Preflight

`pnpm run preflight` runs everything that the Checks workflow runs, in two Turbo
runs after a frozen install:

1. `preflight:checks` builds all packages and sites and runs the ESLint, type,
   and archive checks of the packages and the ESLint and type checks of the
   root. The build of `packages-typedocs` runs TypeDoc.
2. `preflight:repository` runs the tests and the format, spelling, boundaries,
   and target checks in parallel.

Last, it updates the packages list. Both runs show only the logs of failed tasks
and continue after a failure, so one run reports all failures. Run it before
opening or merging a pull request.

## Caching

Turbo caches the ESLint, type, and archive checks. A package's checks rerun when
its files, the builds of its workspace dependencies, its locked dependencies, or
a global input (`.npmrc`, `.nvmrc`, `pnpm-workspace.yaml`, the root
dependencies) change; the root checks rerun when the root files change. Tests
and the format, spelling, boundaries, and target checks always run. To skip the
cache, add `--force` to a `turbo run` command.

How the workflows share the cache is described in
[continuous integration](continuous-integration.md#checks).

## Shared Configurations

The root and every workspace use the shared configurations of this repository.
They are packages like all others and are released with their own versions, so a
change to a rule reaches other projects only through a release. Stricter rules
are major releases; see
[0008](decisions/0008-major-releases-for-stricter-lint-configurations.md).
