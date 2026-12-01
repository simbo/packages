# 📦 Simbo's Packages

> A monorepo for my npm packages.

## Packages

<!-- PACKAGES -->

There are currently _**40**_ packages managed in this repository.

<!-- /PACKAGES -->

See [`PACKAGES.md`](https://github.com/simbo/packages/blob/main/PACKAGES.md) for
a comprehensive list of all packages, and the
[API reference](https://simbo.de/packages/) for their exports.

## Requirements

All packages require Node.js `^24.15.0 || >=26.0.0`. See individual package
READMEs for peer dependencies and configuration requirements.

## Quick Start

Development needs a Linux-based operating system, Node.js as in `.nvmrc` via
[nvm](https://github.com/nvm-sh/nvm), and [pnpm](https://pnpm.io/) 12.

```bash
git clone git@github.com:simbo/packages.git
cd packages
nvm install
pnpm install
pnpm run each:build
pnpm run preflight
```

See [development](docs/development.md) for everyday commands.

## Documentation

The [documentation](docs/README.md) explains why the repository is built the way
it is, from its purpose to the details:

- [Purpose](docs/purpose.md) and [architecture](docs/architecture.md)
- [Package conventions](docs/package-conventions.md) and
  [supported environments](docs/supported-environments.md)
- [Tooling and checks](docs/tooling-and-checks.md)
- [Releases](docs/releases.md), [changesets](docs/changesets.md), and
  [continuous integration](docs/continuous-integration.md)
- [Decision records](docs/decisions/README.md)

Runbooks for maintenance are in [MAINTAINING.md](MAINTAINING.md) and
[NPM_PUBLISHING.md](NPM_PUBLISHING.md).

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2025/)
