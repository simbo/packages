# Development

How to set up the repository and the commands for everyday work. The commands
use pnpm filters (`<PNPM_SELECTOR>`) or Turbo filters (`<TURBO_SELECTOR>`), such
as a package name, to run for a single workspace.

## Requirements

- a Linux-based operating system
- Node.js as in `.nvmrc`, installed with [nvm](https://github.com/nvm-sh/nvm)
- [pnpm](https://pnpm.io/) 12, in the exact version of `packageManager` in
  `package.json`

## Setup

```bash
git clone git@github.com:simbo/packages.git
cd packages
nvm install
pnpm install
pnpm run each:build
```

## Building

```bash
# build all packages
pnpm run each:build

# build a package
pnpm run each:build --filter=<TURBO_SELECTOR>
```

## Dependencies

```bash
# install dependencies for all workspaces
pnpm install

# add a dependency to a workspace
pnpm add --filter=<PNPM_SELECTOR> [-D] <DEPENDENCY>

# remove a dependency from a workspace
pnpm remove --filter=<PNPM_SELECTOR> <DEPENDENCY>
```

Update dependencies as described in
[MAINTAINING.md](../MAINTAINING.md#npm-dependency-updates).

## Tests

```bash
# run all tests for all packages
pnpm run test
# or for a specific package
pnpm run --filter=<PNPM_SELECTOR> test

# run tests in watch mode
pnpm run [--filter=<PNPM_SELECTOR>] test:watch

# run tests in ui mode
pnpm run [--filter=<PNPM_SELECTOR>] test:ui

# run repository helper script tests
pnpm run test --project scripts
```

To open the test UI, use the URL containing the authentication token printed by
Vitest.

## Checks

```bash
# run all possible checks, builds, and tests
pnpm run preflight

# run checks for all packages
pnpm run each:check

# run repository-level checks
pnpm run check

# prettier (formats the whole repository)
pnpm run check:format
pnpm run fix:format

# eslint
pnpm run [--filter=<PNPM_SELECTOR>] check:eslint
pnpm run [--filter=<PNPM_SELECTOR>] fix:eslint

# cspell
pnpm run check:spelling

# types
pnpm run [--filter=<PNPM_SELECTOR>] check:types

# package archives (after the build)
pnpm run [--filter=<PNPM_SELECTOR>] check:pack

# workspace boundaries
pnpm run check:boundaries

# workspace targets (after building @simbo/monorepo-utils)
pnpm run check:targets
```

[Tooling and checks](tooling-and-checks.md) explains what each check does.

## API Reference

The TypeDoc pages are the private site `sites/packages-typedocs`; see its
[README.md](../sites/packages-typedocs/README.md).

```bash
# build all packages and the TypeDoc pages
pnpm exec turbo run build --filter=packages-typedocs

# serve the pages locally
pnpm --filter=packages-typedocs run serve
```

## Packages List

```bash
# update PACKAGES.md and the package count in README.md
pnpm run packages-list
```
