# Architecture

The repository is a pnpm workspace orchestrated by Turborepo. Every package is a
workspace with one layer tag, Turbo runs the tasks of all workspaces in
dependency order and caches their results, and the root holds the shared
tooling, the repository checks, and the release scripts.

## Workspaces

`pnpm-workspace.yaml` and `workspaces` in the root `package.json` list three
kinds of workspaces:

| Folder            | Content                                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------- |
| `packages/<name>` | One published package each, such as `@simbo/eslint-config` in `packages/eslint-config/`. |
| `sites/<name>`    | Private sites built from packages, currently `packages-typedocs`.                        |
| `changelog/`      | The private `packages-changelog`, which holds the changelog of the repository.           |

Tools find the workspaces through these patterns, not through `packages/` paths:
the boundaries check, Vitest, and the release scripts all read them.

The pnpm settings in `pnpm-workspace.yaml` apply to every workspace:

- `engineStrict` refuses to install on a Node.js version outside `engines`.
- `minimumReleaseAge` installs only versions that were published at least two
  days ago; the own `@simbo/*` packages are excluded.
- `trustPolicy: no-downgrade` refuses a version whose publishing is less
  trustworthy than that of an earlier version.
- `allowBuilds` names the only dependencies whose install scripts may run.

## Package Layers

Every workspace declares exactly one tag in its `turbo.json`. The root
`turbo.json` defines which tags may depend on each other, including transitive
and development dependencies, and `pnpm run check:boundaries` enforces it.
Decided in [0004](decisions/0004-package-layers.md).

| Tag      | Packages                                            | May depend on                     |
| -------- | --------------------------------------------------- | --------------------------------- |
| `config` | shared configurations, like `eslint-config`         | `config`                          |
| `core`   | utilities without internal dependencies             | `config`                          |
| `lib`    | libraries and plugins                               | `config`, `core`, `lib`           |
| `cli`    | command line tools                                  | `config`, `core`, `lib`           |
| `meta`   | the private `packages-changelog` package            | nothing depends on it             |
| `site`   | private sites in `sites/`, like `packages-typedocs` | everything; nothing depends on it |

No package may depend on `cli`, `meta`, or `site` packages. Every workspace
implicitly depends on the repository root, so the root adds only `config`
packages as development dependencies.

## Tasks

Every workspace provides the same scripts, and Turbo runs them across the
workspaces:

- `build` depends on the builds of the workspace dependencies (`^build`) and
  caches `dist/**`. A workspace that ships other folders declares them as its
  own `outputs`.
- `check:eslint`, `check:types`, and `check:pack` are cached; they rerun when
  their inputs change.
- `test` and the repository checks are never cached.

Tasks of the root are written as `//#<task>`, for example `//#check:eslint`.
They run on the root files and the `scripts/` folder. See
[tooling and checks](tooling-and-checks.md) for every check and its cache.

## The Root

The root is a private workspace that holds:

- the development dependencies that all workspaces use, such as Turbo,
  Changesets, Vitest, ESLint, Prettier, and CSpell, together with the shared
  configurations as `workspace:*` dependencies;
- the repository checks and the configuration files of the tools;
- `scripts/`, the helpers of the checks and the release workflows, each with a
  test next to it;
- the workflows in `.github/workflows/`.

The root uses `@simbo/monorepo-packages-list-cli` from its build output
(`packages-list.config.ts`, `packages-list` script) without declaring it, so the
layer rules stay intact; the Turbo root tasks build it first. This is one of the
[exceptions](exceptions.md).

## Generated Files

Some files are written by tools and never edited by hand:

| File                                            | Written by                                    |
| ----------------------------------------------- | --------------------------------------------- |
| `PACKAGES.md`, the package count in `README.md` | `pnpm run packages-list`, also in the release |
| `CHANGELOG.md` of every workspace               | Changesets in the release                     |
| `version` in every `package.json`               | Changesets in the release                     |
| `pnpm-lock.yaml`                                | pnpm                                          |

The generated part of `README.md` is enclosed in `<!-- PACKAGES -->` markers.
