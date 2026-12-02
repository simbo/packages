# Documentation

The documentation of this repository for people: why it exists, how it is built,
and the rules its packages follow. It starts with the purpose and builds up from
there. The pages state the rules; the reasons are in the linked
[decision records](decisions/README.md).

## Pages

Read in this order to learn the repository; jump to a page to look something up.

1. [Purpose](purpose.md): what the repository is for, what it contains, and the
   principles that every other page builds on.

2. [Architecture](architecture.md): workspaces, package layers, Turbo, the root,
   and generated files.

3. [Supported environments](supported-environments.md): Node.js versions,
   browsers, ECMAScript versions, and the target of every workspace.

4. [Package conventions](package-conventions.md): the files, structure, types,
   tests, and documentation of a package.

5. [Tooling and checks](tooling-and-checks.md): the tools, what every check
   does, `preflight`, and caching.

6. [Ignores](ignores.md): how the tools find the files they skip, and where an
   ignore belongs.

7. [Releases](releases.md): how changesets become releases, tags, GitHub
   releases, npm versions, and pages.

8. [Changesets](changesets.md): how to write changesets and preview the
   changelogs.

9. [Continuous integration](continuous-integration.md): the workflows and how
   they hand over to each other.

10. [Development](development.md): requirements, setup, and everyday commands.

11. [Exceptions](exceptions.md): where the repository deviates from its own
    rules, and why.

12. [About this documentation](documentation.md): where each kind of document
    lives and how the pages are written.

## Other Documents

| Document                                        | Content                                                      |
| ----------------------------------------------- | ------------------------------------------------------------ |
| [README.md](../README.md)                       | The entry to the repository with a quick start.              |
| [PACKAGES.md](../PACKAGES.md)                   | The generated list of all packages.                          |
| [MAINTAINING.md](../MAINTAINING.md)             | Runbooks for recurring maintenance.                          |
| [NPM_PUBLISHING.md](../NPM_PUBLISHING.md)       | First publishes, trusted publishing, and retries.            |
| [Changelog](../changelog/CHANGELOG.md)          | Changes to the repository itself.                            |
| [API reference](https://simbo.de/packages/)     | The TypeDoc pages, built by `sites/packages-typedocs`.       |
| `README.md` and `CHANGELOG.md` of every package | Usage and changes of the package.                            |
| [AGENTS.md](../AGENTS.md)                       | Rules for coding assistants; not part of this documentation. |

## Tasks

| Task                                    | Where                                                                                        |
| --------------------------------------- | -------------------------------------------------------------------------------------------- |
| Set up the repository                   | [Development](development.md#setup)                                                          |
| Understand a failed check               | [Tooling and checks](tooling-and-checks.md#checks)                                           |
| Write a changeset                       | [Changesets](changesets.md)                                                                  |
| Add a package                           | [Package conventions](package-conventions.md), [runbook](../MAINTAINING.md#adding-a-package) |
| Ignore a generated file                 | [Ignores](ignores.md)                                                                        |
| Find out why a release did not happen   | [Releases](releases.md), [runbook](../MAINTAINING.md#releases-and-npm-publishing)            |
| Publish a package to npm the first time | [NPM_PUBLISHING.md](../NPM_PUBLISHING.md#first-publish-use-the-release-tarball)              |
| Record a decision                       | [Decision records](decisions/README.md)                                                      |
