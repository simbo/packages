# 0011: Changesets by Topic

- **Status:** accepted
- **Date:** 2026-11-14

## Context

Changelogs are generated from changesets. A changeset that mixes several changes
produces an entry that is hard to read, and changes without a changeset are
missing from every changelog. Changes to the repository itself, such as tooling
and CI, belong to no published package.

## Decision

Every pull request carries at least one changeset, with one topic each and a
one-sentence summary first. A change that users of a published package notice
gets a changeset for that package; everything else gets one for the private
`packages-changelog`, which holds the changelog of the repository. Empty
changesets are not allowed.

## Alternatives

- Changelogs written by hand: drift from the changes and are forgotten.
- Changelogs generated from commit messages: mix internal changes with what
  users need to know.
- Changes to tooling without a changeset: the repository would have no record of
  them.

## Consequences

Every change is recorded, and every merge to `main` makes a release, at least of
`packages-changelog`. A pull request with several topics needs several
changesets.
