# Design Tokens

> **Status:** Accepted.  
> Decided in [0026](decisions/0026-design-tokens-as-values.md).

The values of the brand are in one file,
[`tokens/simbo-brand.tokens.json`](../tokens/simbo-brand.tokens.json), in the
[Design Tokens Format](https://www.designtokens.org/) of the W3C Design Tokens
Community Group (DTCG). It is part of every brand kit. The file holds values
only; tools that read DTCG turn it into the code a project needs.

## Tokens

| Token                        | Value     | Use                                                                     |
| ---------------------------- | --------- | ----------------------------------------------------------------------- |
| `color.brand.c44`            | `#CC4444` | The brand color: artwork, avatar and bot avatar grounds, brand graphics |
| `color.artwork.ink`          | `#000000` | The artwork on light grounds                                            |
| `color.artwork.light`        | `#EBEBEB` | The artwork on dark grounds                                             |
| `color.artwork.white`        | `#FFFFFF` | The artwork on C44, on pictures, and on dark print grounds              |
| `size.minimum.symbol`        | 16px      | Minimum height of the symbol                                            |
| `size.minimum.lockup`        | 20px      | Minimum height of the lockup                                            |
| `size.minimum.branded-title` | 20px      | Minimum height of a branded title                                       |
| `size.minimum.avatar`        | 64px      | Minimum size of the avatar and the bot avatars                          |

The rules behind the values are in the guides for [color](color.md), the
[artwork](artwork.md), the [graphics](graphics.md), and the [avatar](avatar.md).
Each token carries its rule as a `$description`. The link to the rules in the
`$description` of the file points to the workspace on `main`; in the brand kit,
to the tag of its release.

C44 stays a brand color in every derived form: never an interface color, never a
text color.

## Format

The file uses a small subset of DTCG:

- Groups named in kebab-case, `$type` on the top groups, `$description` on every
  token

- Colors in sRGB: `components` from 0 to 1 and `hex` in uppercase

- Dimensions in `px`, as whole numbers

- No aliases and no extensions

[`src/lib/tokens.ts`](../src/lib/tokens.ts) reads the file and rejects anything
outside this subset. The builds of the artwork and the graphics and the checks
of the avatar and bot exports take their colors from it. The tests check that
the guides and the README of the brand kit state the same values.

## Not Included

- **Typography:** The typefaces are for graphics, documents, and slides
  ([typography](typography.md)); websites use Primer's stacks.

- **Web colors:** Websites follow Primer and keep their own palette.

- **Clear space:** a ratio in the units of each artwork, not a size; see the
  [artwork](artwork.md#clear-space).

- **Generated code:** No CSS, SCSS, or JavaScript is built here.

## License

The token file is under the MIT license ([`LICENSE.md`](../LICENSE.md)). The
license covers the values, not the artwork: the files of the artwork are brand
assets under the [brand usage policy](../BRAND-USAGE.md).
