# 0012: Every Merge Releases on Its Own

- **Status:** accepted
- **Date:** 2026-11-30

## Context

The Release workflow releases only the commit that the Checks workflow tested;
`main` must still be at it. When a second pull request merges before the release
of the first one, the release of the first merge stops, and the next release
combines both.

## Decision

A pull request merges only on top of a released `main`. The check "Base Must Be
Released" fails while the base has unreleased changesets, that is, changeset
files that `changeset version` would consume, or invalid ones. Pushes to `main`
dispatch the release by the same rule.

## Alternatives

- Release whatever `main` holds: releases combine merges and may include commits
  that were not checked together.
- Release on demand: changesets pile up, and the release no longer matches a
  merge.

## Consequences

Every merge has its own release. After a merge, other pull requests wait for the
release commit and are updated, which branch protection requires anyway. If the
release cannot finish, a fix can be merged without waiting for the requirements,
and it is released together with the pending changesets.
