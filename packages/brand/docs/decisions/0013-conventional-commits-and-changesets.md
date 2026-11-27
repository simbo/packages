# 0013: Conventional Commits and Changesets

- **Status:** accepted
- **Date:** 2026-11-15

## Context

The npm packages already use Conventional Commits with a required scope and
write changesets by topic. Other repositories follow these rules only partly,
and their changelogs differ in format.

## Decision

All projects use Conventional Commits with a required scope and record every
change that users notice in a changeset, following the
[conventions](../conventions.md#commits) for commits, branches, and changesets.
Changelogs are generated from the changesets. Branch names carry the commit type
as prefix.

There are no issue or pull request templates.

## Alternatives

- Changelogs written by hand: drift from the commits and are forgotten.

- Changelogs generated from commit messages: mix internal changes with what
  users need to know.

- Issue and pull request templates: structure for contributions that a project
  maintained by one person rarely receives.

## Consequences

In a repository with one package, a pull request needs a changeset when users
notice its change. A check decides by its paths and counts every path not listed
as tooling; changes to tooling, CI, or tests alone make no release. In
monorepos, every change gets a changeset, and a meta package keeps the changelog
of the repository itself. Repositories without Changesets are aligned in the
integration phase.
