# 0005: Supported Node.js Versions

- **Status:** accepted
- **Date:** 2026-11-27

## Context

Packages that support Node.js versions that are no longer maintained cannot use
newer APIs and are tested against environments that receive no fixes. Packages
that support only the newest versions exclude users of the current LTS lines.

## Decision

- `engines` in every `package.json` lists the release lines that Node.js itself
  still maintains.
- `@types/node` follows the lowest supported major.
- `.nvmrc` holds the current Active LTS release, for development and all
  workflows.

## Alternatives

- Only the Active LTS: excludes users of the maintained older line.
- Keep old lines longer: holds back APIs and dependencies for versions without
  fixes.

## Consequences

Dropping a release line is a breaking change for every published package, so
every package gets a major release when a line reaches its end of life. The
`@simbo/tsconfig` presets follow the lowest supported version.
