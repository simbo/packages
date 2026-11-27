# 0027: Graphics from the Artwork and the Fonts

- **Status:** accepted
- **Date:** 2026-11-17

## Context

Projects need files for their organizations, repositories, and READMEs: an
avatar and social previews of 1280 × 640px, by their position
([0024](0024-brand-architecture.md)). Their names are set in Source Sans 3
([0022](0022-typography-for-brand-graphics.md)) next to the symbol, never next
to the wordmark. An SVG shown as an image on GitHub loads no fonts, and a
renderer of PNG files uses the fonts of its machine. So set text must become
outlines to look the same everywhere.

## Decision

**Branded title:** the symbol and the name of a branded project, in one color of
the artwork. The name is set in Source Sans 3 Semibold with kerning and the
letter spacing of titles, −1%. The symbol reaches from the baseline to the
ascender of the name, as it reaches the ascender of the wordmark in the lockup.
The space to the name is 52.5/148 of the height of the symbol, as in the lockup.
Semibold matches the even stroke of the wordmark, so symbol and name read as one
sign; Bold outweighs the symbol. A branded title keeps the cap height of its
name as clear space and is at least 20px high from the ascender to the baseline
of the name.

**Social previews:** 1280 × 640px, by the rules of
[0024](0024-brand-architecture.md). Branded previews are white on C44 with the
branded title, generic ones in the colors of Primer with the lockup in the
corner. Independent ones follow their own design with the lockup laid over it.
The name, the description, and the address are left-aligned; branded previews
center the block vertically, generic previews start it at the top
([0024](0024-brand-architecture.md)). The address is set in Fira Code Medium.

**Organization avatar:** the square app icon at 1024px.

**Build:** `graphics/source/` generates every file from the artwork, the tokens,
and the fonts. Text is shaped by HarfBuzz through `harfbuzzjs`, a development
dependency, with the default features of each font, such as kerning and the
ligatures of Fira Code. It becomes outlines; the files contain filled paths
only.

`fonts/` keeps the weights of [0022](0022-typography-for-brand-graphics.md)
under the OFL: Source Sans 3 Regular, Semibold, and Bold; the build uses
Semibold and Regular. Fira Code Regular and Medium are kept for code; the
addresses in social previews use Medium.

The colors of generic previews come from the tokens of Primer Primitives, a
development dependency of major version 11, read from its resolved JSON files.

PNG files are rendered from the SVG files with `sharp`. Independent previews are
the projects' own pictures with the lockup laid over them, saved as JPEG, since
pictures are too large as PNG. This repository keeps their pictures as the
sources of their previews.

**README files:** `graphics/readme/` holds the symbol in C44 and the lockup in
ink and light under stable names, for the symbol before the title and the lockup
of READMEs ([0012](0012-readme-structure-per-type.md)).

Repository icons and templates for slides or documents are made when a need
appears.

## Alternatives

- Bold for the names, as for titles in graphics: outweighs the symbol.

- Regular: reads as a caption, not as part of the sign.

- The symbol at cap height: looks too small next to the name; its round halves
  need the ascender, as in the lockup.

- Text as SVG text with a web font: not loaded where SVG files are shown as
  images, such as on GitHub.

- Rendering text with the fonts of the system: differs between machines.

- `opentype.js`: fails on the contextual features of Fira Code, so no ligatures,
  and writes wrong path data with letter spacing.

- A font parser of its own: kerning from the GPOS table is too much work for
  this repository.

- Setting text in a headless browser: a much heavier dependency, with results
  that depend on its version.

- Downloading the fonts at build time: needs the network and a pinned hash for
  no gain; the OFL allows keeping them.

- The address in Source Sans 3, or without the blue of Primer in generic
  previews: a quieter line. But the address is code, a handle or a domain, and
  Fira Code with its ligatures sets it as such. In generic previews, the blue
  follows the look of GitHub.

- Light grounds for branded social previews: C44 is the color of brand graphics
  ([color](../color.md)), and white on C44 works on light and dark pages.
  Generic previews are not brand graphics and follow Primer.

## Consequences

A new preview needs only the name, the description, and the address. Names that
do not fit a social preview step down and break, and fail the build only at the
end, instead of being cropped.

The outlines depend on the font files and on HarfBuzz; a change of either
changes the files, which the tests show.

Independent projects design their own graphics and only follow the rules for the
lockup.
