# 0012: One README Structure per Project Type

- **Status:** accepted
- **Date:** 2026-11-15

## Context

The npm packages already share one README structure. Other repositories each use
their own section names and order, and badges range from none to six per README.

## Decision

Every project type has one README structure with fixed section names and order:
library, GitHub Action, app, monorepo, and personal setup. The structures are in
the [conventions](../conventions.md#readme).

The one-line description is the same in three places: the GitHub description,
the tagline below the README title, and the `description` in `package.json`.

READMEs carry the symbol and the lockup small, by the position of the project
([0024](0024-brand-architecture.md)). The symbol in C44 stands before the title
of branded projects only, as the title symbol. It has a gap of 0.14 of its
height built in, as wide as the cut in the disc. With the one space after it,
symbol and title read as one line on every common renderer. The lockup closes
every README at the root of a repository or package and the profile READMEs,
after a thematic break. It takes the color of text, ink or light with the color
scheme of the viewer, and is linked to the website of the brand.

READMEs have no graphic headers, except independent projects in their own
design. Only independent projects may set a project emoji in the H1
([0009](0009-emojis-where-they-fit.md)).

Badges are few and informative: they show state that a reader cannot see at a
glance, such as the CI status or the published version. Badges that only
decorate or boast are not used.

## Alternatives

- A graphic header in every README: too prominent for most repositories.

- The lockup below the title: competes with the name of the repository, which is
  the main thing.

- A badge with the lockup: below the minimum size of the lockup at the height of
  common badges.

- A free structure per repository: faster at first, but every README has to be
  learned anew.

- One structure for all types: forces sections such as Inputs onto projects that
  have none.

- Two non-breaking spaces between the symbol and the title: they have to be set
  in every README, are often forgotten, and need an HTML entity. The title
  symbol carries the gap in its file instead, so one space is enough.

- The lockup as a `<picture>` with fixed files in ink and light: follows the
  GitHub theme instead of the operating system, but needs two files and more
  markup per README. The single file that switches by the color scheme is
  simpler; its wrong tone when system and GitHub disagree is accepted. The
  `<picture>` stays the way out if that fails in practice.

## Consequences

A reader who knows one README of a type finds their way in every other one.
Existing READMEs are aligned in the integration phase.
