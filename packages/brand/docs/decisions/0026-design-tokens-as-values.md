# 0026: Design Tokens as Values

- **Status:** accepted
- **Date:** 2026-11-17

## Context

The brand's values were written in several places: in the guides, in the build
of the artwork, and in the checks of the avatar exports. Packages built from the
release, such as a future one in the packages repository, need the same values
in a form they can process. The roadmap planned design tokens in the W3C DTCG
format with generated CSS and SCSS.

Websites follow Primer ([0007](0007-web-styling-follows-primer.md)) and keep
their own palette ([0006](0006-website-palette-is-separate.md)). The typefaces
of the brand are for graphics, documents, and slides only
([0022](0022-typography-for-brand-graphics.md)).

## Decision

One file,
[`tokens/simbo-brand.tokens.json`](../../tokens/simbo-brand.tokens.json), holds
the brand color C44 and the colors of the artwork. It also holds the minimum
sizes of the symbol, the lockup, the branded titles, and the avatar, grouped
under `size.minimum` by what they limit. It uses the stable DTCG format. Colors
are sRGB with their components and the hex value in uppercase; sizes are in px.
Every token carries its rule of use as a description. The file is the single
source: the build reads it, and tests check that the guides match it.

The release ships the file as it is. This repository generates no CSS, SCSS, or
other code from it; consumers such as packages derive what they need.

The token file is under the MIT license: it holds values, not the artwork. The
files of the artwork stay brand assets under the
[brand usage policy](../../BRAND-USAGE.md).

## Alternatives

- Generated CSS and SCSS, as the roadmap planned: makes this repository a code
  package and invites C44 as an interface color, against
  [0005](0005-brand-color-c44.md).

- Typography as tokens: the typefaces are not used on the web, and graphics and
  slides are not built from tokens.

- Clear space as tokens: it is a ratio in the units of each artwork, not a size.

- Sizes grouped by element, such as `size.artwork.symbol`: the path does not say
  that they are minimums, and a size of another kind would not fit next to them.
  It can be added once a package renders the artwork with its margin.

- A flat JSON map of names to values: fewer rules, but without a standard,
  types, or descriptions.

- A JavaScript or TypeScript module: again a code package.

- Style Dictionary or another generator: a dependency for a file that needs no
  build.

## Consequences

Phase 7 delivers a data file instead of stylesheets, and the roadmap changes
accordingly. Packages need their own step to turn tokens into code.

A change of a value is a change of the token file, and the tests fail until the
guides follow.

Only the subset of the DTCG format in use is accepted; aliases, other color
spaces, or units first need an extension of the reader in `lib/tokens.ts`.
