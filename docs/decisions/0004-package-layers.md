# 0004: Package Layers

- **Status:** accepted
- **Date:** 2026-11-14

## Context

With many packages in one workspace, any package can depend on any other.
Without rules, dependencies form cycles, shared configurations start to depend
on libraries, and the root pulls in packages that it should only use.

## Decision

Every workspace declares one layer tag in its `turbo.json`: `config`, `core`,
`lib`, `cli`, `meta`, or `site`. The root `turbo.json` defines which tags may
depend on each other, including transitive and development dependencies, and
`turbo boundaries` enforces it. Nothing depends on `cli`, `meta`, or `site`
packages, and the root adds only `config` packages as development dependencies.

## Alternatives

- Rules only in the documentation: break unnoticed.
- No layers: cycles and accidental dependencies.

## Consequences

Every new package needs a layer. A package that needs a dependency against the
direction of the layers must move to another layer or be split. The root uses
the packages list CLI from its build output without declaring it, which is
recorded as an [exception](../exceptions.md).
