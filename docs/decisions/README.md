# Decision Records

The format and the index of the decision records. Every basic decision about the
repository gets a record here, so that it can be traced and revisited later; see
[0001](0001-record-decisions.md).

## Format

- One file per decision: `<NNNN>-<SHORT-TITLE>.md`, where `<NNNN>` is the next
  four-digit number and `<SHORT-TITLE>` a short form of the title in kebab-case.
  Refer to a record by its number, such as "0004", and link it.
- Once accepted, records are never rewritten. A changed decision gets a new
  record that supersedes the old one; the old one only gets its status updated.
- Status is one of `proposed`, `accepted`, or `superseded by <NNNN>`.
- Keep records short: the decision in a few sentences, the reasons in the
  context and the alternatives.

```md
# <NNNN>: <TITLE>

- **Status:** proposed
- **Date:** <YYYY-MM-DD>

## Context

Why a decision is needed and what constrains it.

## Decision

What was decided, as short as possible, one topic per paragraph.

## Alternatives

What was considered and why it was rejected.

## Consequences

What follows from the decision, including the downsides.
```

`<TITLE>` is the decision in Title Case, and `<YYYY-MM-DD>` the date of the
decision. Records written after the fact use the date of the change that
introduced the decision.

## Index

| No.                                                             | Decision                                        | Status     |
| --------------------------------------------------------------- | ----------------------------------------------- | ---------- |
| [0001](0001-record-decisions.md)                                | Record decisions                                | `accepted` |
| [0002](0002-documentation-in-docs.md)                           | Documentation in `docs/`, written for GitHub    | `accepted` |
| [0003](0003-one-monorepo-for-all-packages.md)                   | One monorepo for all packages                   | `proposed` |
| [0004](0004-package-layers.md)                                  | Package layers                                  | `accepted` |
| [0005](0005-supported-nodejs-versions.md)                       | Supported Node.js versions                      | `accepted` |
| [0006](0006-targets-select-the-presets.md)                      | Targets select the presets                      | `accepted` |
| [0007](0007-types-in-type-files.md)                             | Types in type files                             | `accepted` |
| [0008](0008-major-releases-for-stricter-lint-configurations.md) | Major releases for stricter lint configurations | `accepted` |
| [0009](0009-ignores-in-the-root-gitignore.md)                   | Ignores in the root `.gitignore`                | `accepted` |
| [0010](0010-css-reset-and-normalize-keeps-its-paths.md)         | `css-reset-and-normalize` keeps its paths       | `accepted` |
| [0011](0011-changesets-by-topic.md)                             | Changesets by topic                             | `accepted` |
| [0012](0012-every-merge-releases-on-its-own.md)                 | Every merge releases on its own                 | `accepted` |
| [0013](0013-build-once-publish-the-release-tarball.md)          | Build once, publish the release tarball         | `accepted` |
| [0014](0014-sites-are-released-like-packages.md)                | Sites are released like packages                | `accepted` |
