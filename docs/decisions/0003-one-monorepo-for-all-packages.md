# 0003: One Monorepo for All Packages

- **Status:** proposed
- **Date:** 2025-08-17

## Context

The packages share their tooling: the configurations for ESLint, Prettier,
TypeScript, and CSpell, the tests, the checks, and the release workflows. Some
packages depend on others, and the shared configurations are used by the
packages themselves. Packages that lived in their own repositories, such as
`css-reset-and-normalize`, were moved into this one.

## Decision

All packages live in one pnpm workspace, orchestrated by Turborepo, with one
toolchain, one set of checks, and one release pipeline. Every package keeps its
own version, changelog, tags, and releases.

## Alternatives

- One repository per package: every repository needs its own copy of the tooling
  and workflows, and changes across packages need one pull request per
  repository.

## Consequences

A change to a shared configuration is checked against all packages before it is
released. The repository needs rules that one-package repositories do not:
[package layers](0004-package-layers.md), tags with the package name, and
changesets per workspace.
