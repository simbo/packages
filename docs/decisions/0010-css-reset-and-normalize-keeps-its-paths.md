# 0010: `css-reset-and-normalize` Keeps Its Paths

- **Status:** accepted
- **Date:** 2026-11-30

## Context

Every package writes its build output to `dist/`. `css-reset-and-normalize` came
from its own repository with its output in `css/` and `scss/`. Its users load
the files by path: from CDNs such as jsDelivr and unpkg, through Sass load
paths, and as direct file paths. These resolve through the path in the archive,
not through `exports`.

## Decision

`css-reset-and-normalize` keeps writing to `css/` and `scss/`. Its `turbo.json`
declares both as build outputs, and the root `.gitignore` lists both folders.

## Alternatives

- Build into `dist/` with `exports` aliases for the old paths: the aliases do
  not help CDN URLs, Sass load paths, or direct paths, so the move would be a
  major release.
- A `.gitignore` in the package: Prettier does not read it, so the exception
  would only move into `.prettierignore`; see
  [0009](0009-ignores-in-the-root-gitignore.md).

## Consequences

The package is an [exception](../exceptions.md) to the `dist/` rule, with two
entries in the root `.gitignore` that stay on purpose.
