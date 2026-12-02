# 0006: Targets Select the Presets

- **Status:** accepted
- **Date:** 2026-11-29

## Context

A package that runs in browsers needs other TypeScript libs, ESLint globals, and
`sideEffects` than one that runs in Node.js. When the configurations do not
match where a package runs, code can use APIs that its environment lacks, and
bundlers cannot drop unused modules.

## Decision

The target of a public workspace follows from its `package.json`: `engines.node`
makes it `node`, `browserslist` makes it `browser`, and both make it
`universal`. The target selects the presets of `@simbo/tsconfig` and
`@simbo/eslint-config` and the Vitest environment. `browser` and `universal`
workspaces declare `sideEffects`. `scripts/check-targets.js` enforces all of it.

## Alternatives

- Choose the presets freely per package: mismatches are found only by users.

## Consequences

Where a package runs is declared once, in `package.json`. A change of the
environment changes the presets, and the check fails until both match.
