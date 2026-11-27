# 0022: Typography for Brand Graphics

- **Status:** accepted
- **Date:** 2026-11-17

## Context

The wordmark is constructed ([0014](0014-wordmark-with-an-even-stroke.md)) and
uses no typeface. Websites use the font stacks of Primer
([0007](0007-web-styling-follows-primer.md)). Brand graphics, such as social
previews, as well as documents and slides still need text, and code in them
needs a monospace typeface.

The typefaces must be freely licensed, so that they cause no costs and need no
license management. They must stand calmly next to the wordmark: related in
their clarity, without imitating its geometry.

## Decision

Brand graphics, documents, and slides use two typefaces, both under the SIL Open
Font License:

| Role | Typeface                                                    | Weights                    |
| ---- | ----------------------------------------------------------- | -------------------------- |
| Text | [Source Sans 3](https://github.com/adobe-fonts/source-sans) | Regular, Semibold, Bold    |
| Code | [Fira Code](https://github.com/tonsky/FiraCode)             | Regular, Medium; ligatures |

Websites keep the font stacks of Primer. Nothing is loaded for the brand there.

## Alternatives

- Fira Sans: one family with Fira Code, but livelier than the strict wordmark.

- Inter: very clear on screens, but the look of software interfaces of its time,
  and its `o` and `b` do not fit the wordmark ([references](../references.md)).

- Public Sans: neutral to the point of blandness.

- A geometric typeface in the tradition of Futura, such as Jost: competes with
  the wordmark.

- Helvetica, Futura, or Frutiger themselves: classics, but commercially
  licensed.

- Brand typefaces on websites as well: adds loading and licenses for little
  gain, as [0007](0007-web-styling-follows-primer.md) found.

## Consequences

The weights above are kept in the repository under the OFL, with their license;
other formats of them come from the official sources.

Source Sans 3 sits between the classic grotesques and Frutiger and leaves the
wordmark the only geometric element.

Generated graphics, such as social previews, set their text as outlines from
these files ([0027](0027-graphics-from-the-artwork-and-the-fonts.md)).
