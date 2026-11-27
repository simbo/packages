# Decision Records

> **Status:** Accepted.  
> The format and the index of the decision records.

Every basic decision about the brand gets a record here, so that it can be
traced and revisited later.

## Format

- One file per decision: `<NNNN>-<SHORT-TITLE>.md`, where `<NNNN>` is the next
  four-digit number and `<SHORT-TITLE>` a short form of the title in kebab-case.

- Once published, records are never rewritten. A changed decision gets a new
  record that supersedes the old one; the old one only gets its status updated.

- Status is one of `proposed`, `accepted`, or `superseded by <NNNN>`.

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
decision.

## Index

| No.                                                         | Decision                                      | Status     |
| ----------------------------------------------------------- | --------------------------------------------- | ---------- |
| [0001](0001-record-decisions.md)                            | Record decisions                              | `accepted` |
| [0002](0002-avatar-stays-as-is.md)                          | Avatar stays as it is                         | `accepted` |
| [0003](0003-timeless-and-neutral.md)                        | Timeless, neutral, no monogram, no clichés    | `accepted` |
| [0004](0004-references-for-the-artwork.md)                  | References for the artwork                    | `accepted` |
| [0005](0005-brand-color-c44.md)                             | Brand color C44                               | `accepted` |
| [0006](0006-website-palette-is-separate.md)                 | Website palette stays separate                | `accepted` |
| [0007](0007-web-styling-follows-primer.md)                  | Web styling follows Primer                    | `accepted` |
| [0008](0008-public-language-is-english.md)                  | Public language is English                    | `accepted` |
| [0009](0009-emojis-where-they-fit.md)                       | Emojis where they fit                         | `accepted` |
| [0010](0010-neutral-voice-and-title-case.md)                | Neutral voice and Title Case                  | `accepted` |
| [0011](0011-mit-license-with-first-year.md)                 | MIT license with the year of the first commit | `accepted` |
| [0012](0012-readme-structure-per-type.md)                   | One README structure per project type         | `accepted` |
| [0013](0013-conventional-commits-and-changesets.md)         | Conventional Commits and Changesets           | `accepted` |
| [0014](0014-wordmark-with-an-even-stroke.md)                | Wordmark with an even stroke                  | `accepted` |
| [0015](0015-symbol-a-disc-cut-and-shifted.md)               | Symbol, a disc cut and shifted                | `accepted` |
| [0016](0016-applications-of-the-symbol.md)                  | Applications of the symbol                    | `accepted` |
| [0017](0017-lockup-clear-space-and-minimum-sizes.md)        | Lockup, clear space, and minimum sizes        | `accepted` |
| [0018](0018-neutral-tones-of-the-artwork.md)                | Neutral tones of the artwork                  | `accepted` |
| [0019](0019-terms-of-the-artwork.md)                        | Terms of the artwork                          | `accepted` |
| [0020](0020-licensing-of-the-brand.md)                      | Licensing of the brand                        | `accepted` |
| [0021](0021-purpose-of-the-repository-and-the-brand-kit.md) | Purpose of the repository and the brand kit   | `accepted` |
| [0022](0022-typography-for-brand-graphics.md)               | Typography for brand graphics                 | `accepted` |
| [0023](0023-avatar-artwork-and-bots.md)                     | Avatar, artwork, and bots                     | `accepted` |
| [0024](0024-brand-architecture.md)                          | Brand architecture                            | `accepted` |
| [0025](0025-automation-acts-as-the-bots.md)                 | Automation acts as the bots                   | `accepted` |
| [0026](0026-design-tokens-as-values.md)                     | Design tokens as values                       | `accepted` |
| [0027](0027-graphics-from-the-artwork-and-the-fonts.md)     | Graphics from the artwork and the fonts       | `accepted` |
