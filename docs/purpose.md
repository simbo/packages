# Purpose

This repository is the home of Simbo's npm packages: shared configurations for
development tools, small utilities, libraries, plugins, and command line tools.
All of them are developed, checked, and released together, with one toolchain
and one release pipeline.

## What It Contains

Every package is a workspace with its own version, changelog, and release. The
[packages list](../PACKAGES.md) names all of them; by kind, there are:

- **Shared configurations** for ESLint, Prettier, TypeScript, CSpell,
  Commitlint, Browserslist, and Rollup, along with the CSpell dictionaries.
- **Utilities** without internal dependencies, such as `@simbo/git-exec`,
  `@simbo/plural`, or the stylesheet `css-reset-and-normalize`.
- **Libraries and plugins** for Git, GitHub Actions, monorepos, `package.json`
  files, error handling, and Vite.
- **Command line tools**, such as `@simbo/monorepo-packages-list-cli`, which
  writes the packages list of this repository.

Two private workspaces belong to the repository itself and are never published
to npm: the site `packages-typedocs`, which builds the
[API reference](https://simbo.de/packages/), and `packages-changelog`, which
holds the [changelog of the repository](../changelog/CHANGELOG.md).

The packages are meant for any project that uses them, in and outside this
repository. The repository itself uses its own shared configurations for its
checks.

## Principles

The rest of the documentation builds on these principles. Each links the page
that explains it and the decision behind it.

1. **One repository, one pipeline.** All packages share the tooling, the checks,
   and the release workflows. See [architecture](architecture.md) and
   [0003](decisions/0003-one-monorepo-for-all-packages.md).

2. **Dependencies point one way.** Packages belong to layers, and a check
   rejects dependencies against the direction of the layers. See
   [architecture](architecture.md#package-layers) and
   [0004](decisions/0004-package-layers.md).

3. **Packages support what their platforms still support.** Node.js versions
   follow the maintenance of Node.js, browsers follow Baseline. See
   [supported environments](supported-environments.md) and
   [0005](decisions/0005-supported-nodejs-versions.md).

4. **Every change is recorded.** Every pull request carries a changeset, and the
   changelogs are generated from them. See [changesets](changesets.md) and
   [0011](decisions/0011-changesets-by-topic.md).

5. **Every merge releases on its own.** A pull request merges only on top of a
   released `main`. See [releases](releases.md) and
   [0012](decisions/0012-every-merge-releases-on-its-own.md).

6. **What is checked is what is published.** A package is built and packed once
   for its GitHub release, and npm receives exactly that archive. See
   [releases](releases.md) and
   [0013](decisions/0013-build-once-publish-the-release-tarball.md).

7. **Breaking changes are major releases.** That includes stricter rules in a
   shared configuration and dropped platform versions. See
   [releases](releases.md#versioning) and
   [0008](decisions/0008-major-releases-for-stricter-lint-configurations.md).

## Maintenance

One person maintains the repository. It is public;
[MAINTAINING.md](../MAINTAINING.md#pull-requests-from-contributors) describes
how pull requests from contributors are reviewed. `main` accepts changes only
through squash-merged pull requests.
