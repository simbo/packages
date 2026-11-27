# 0011: MIT License with the Year of the First Commit

- **Status:** accepted
- **Date:** 2026-11-15

## Context

All open-source projects use the MIT license, but the copyright year and the
wording differ between README and `LICENSE.md`. The license links point to
`simbo.mit-license.org/<YEAR>/`, which shows a range up to the current year
instead of a single year.

## Decision

Open-source projects use the MIT license. The copyright year is the year of the
first commit and is never updated.

The README links to
`[MIT © Simon Lepel](https://simbo.mit-license.org/@<YEAR>)`, where `<YEAR>` is
the year of the first commit. The `@` pins the year; without it, the site shows
a range up to the current year. `LICENSE.md` names the same year.

## Alternatives

A year range up to the current year would need yearly updates, or change on its
own when the license site fills it in, and says nothing useful. The year of the
latest release would change with every release.

## Consequences

The year in a project never needs maintenance. Existing license links without
the `@` are corrected in the integration phase.

The brand itself, the workspace `packages/brand`, combines MIT with other
licenses ([0020](0020-licensing-of-the-brand.md)).

The README links depend on the external service `mit-license.org`. The binding
text is the `LICENSE.md` of each project; if the service fails or changes its
text, the links are pointed to `LICENSE.md`.
