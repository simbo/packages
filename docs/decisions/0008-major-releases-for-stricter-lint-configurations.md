# 0008: Major Releases for Stricter Lint Configurations

- **Status:** accepted
- **Date:** 2026-11-27

## Context

Projects that use a shared lint configuration usually accept its minor and patch
updates automatically. A new or stricter rule makes their previously passing
lint run fail, which breaks their build without any change of their own.

## Decision

A release of a shared lint configuration that can make a previously passing lint
run fail is a major release: it enables a rule, makes a rule option or severity
stricter, removes a preset or export, or drops support for a Node.js or ESLint
version. A minor release cannot add lint errors. A patch release does not affect
which errors are reported. `@simbo/eslint-config` documents this in its README.

## Alternatives

- New rules in minor releases: users find out through a failing build.

## Consequences

`@simbo/eslint-config` has more major releases. The bundled plugins are
dependencies with caret ranges, so their own minor releases still reach users
without a release of the configuration and can report new errors; a lockfile
keeps a lint build stable.
