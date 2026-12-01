# 0014: Sites Are Released Like Packages

- **Status:** accepted
- **Date:** 2026-11-30

## Context

The API reference was built by root scripts into `docs/` and deployed by a
workflow that the Release workflow dispatched for every release commit. The
pages were rebuilt from the sources for every deployment and had no version or
archive of their own.

## Decision

Sites live in `sites/` as private workspaces with the layer tag `site`. A site
lists the workspaces it is built from as `workspace:*` dependencies, so that
Turbo builds them first and Changesets releases a patch of the site with every
release of one of them. Sites are released like packages, with a tag and a
GitHub release, but never published to npm. The Docs workflow deploys the
verified archive of the latest stable release of `packages-typedocs`.

## Alternatives

- Build the pages in the root on every release: no version, no verified archive,
  and no simple rollback.

## Consequences

The pages change only through a release, and a re-run for an older tag never
replaces newer pages. Rolling back means deploying an earlier version by hand.
Every new package with a TypeScript API must be added as a dependency of the
site.
