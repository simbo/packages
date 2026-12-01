# 0013: Build Once, Publish the Release Tarball

- **Status:** accepted
- **Date:** 2026-10-21

## Context

A package that is built again for npm can differ from what was checked and
released on GitHub. Publishing to npm can also fail independently of the
release, for example when the registry is unavailable.

## Decision

The GitHub Release workflow builds and packs a package once and publishes the
archive with its checksum as a GitHub release. The Publish workflow downloads
that archive, verifies its identity and checksum, and publishes it to npm with
trusted publishing and provenance, unless the workspace is private. Publishing
never rebuilds or repacks.

## Alternatives

- Build and publish in one step: npm and GitHub could receive different builds,
  and a failed publish would leave no release to retry from.

## Consequences

npm receives exactly the archive of the GitHub release. A GitHub release can
exist before npm makes the version installable, and an npm failure does not
remove the release; it is retried from the same archive.
