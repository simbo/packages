# Color

> **Status:** Accepted.  
> Decided in [0005](decisions/0005-brand-color-c44.md),
> [0006](decisions/0006-website-palette-is-separate.md),
> [0007](decisions/0007-web-styling-follows-primer.md), and
> [0018](decisions/0018-neutral-tones-of-the-artwork.md).

## Brand Color

| Name | Hex       | Use                                                    |
| ---- | --------- | ------------------------------------------------------ |
| C44  | `#CC4444` | Artwork, avatar and bot avatar grounds, brand graphics |

C44 is the only brand color. It belongs to the identity only: the artwork, the
grounds of the avatar and the bot avatars, and brand graphics such as branded
social previews and the symbol in READMEs.

- C44 is never an interface color: no buttons, links, highlights, or website
  accents.

- C44 is never used for text.

- C44 is used sparingly, so it keeps its effect.

## Neutral Tones

The full grayscale from black to white supports C44, as in the avatar. Neutral
tones are not brand colors.

The tones of the artwork are ink `#000000`, light `#EBEBEB`, and white
`#FFFFFF`; ink and light are measured from the avatar
([0018](decisions/0018-neutral-tones-of-the-artwork.md)).

## Combinations

C44, black, and white are never combined as three equal, flat areas, such as
stripes, bands, or any flag-like arrangement
([0005](decisions/0005-brand-color-c44.md)). C44 appears as one area or one
element; the neutral tones bring a range of values instead of only the two
extremes.

## Contrast

Ratios follow WCAG 2.2. Graphics such as the symbol need at least 3:1; text
needs at least 4.5:1. The GitHub grounds are the default and muted backgrounds
of Primer (`@primer/primitives` `11.10.0`). Black and white stand for the two
ends of the neutral tones.

| Color           | On                                 | Ratio   | Graphics     | Text |
| --------------- | ---------------------------------- | ------- | ------------ | ---- |
| C44             | White, GitHub light `#ffffff`      | 4.69:1  | Yes          | —    |
| C44             | GitHub light muted `#f6f8fa`       | 4.41:1  | Yes          | —    |
| C44             | Black `#000000`                    | 4.48:1  | Yes          | —    |
| C44             | GitHub dark `#0d1117`              | 4.04:1  | Yes          | —    |
| C44             | GitHub dark muted `#151b23`        | 3.69:1  | Yes          | —    |
| C44             | GitHub dark dimmed `#212830`       | 3.17:1  | Yes          | —    |
| C44             | GitHub dark dimmed muted `#262c36` | 2.99:1  | No           | —    |
| C44             | Dark tab strip, such as `#35363a`  | 2.57:1  | Favicon only | —    |
| White           | C44                                | 4.69:1  | Yes          | Yes  |
| Black           | C44                                | 4.48:1  | Yes          | No   |
| Light `#EBEBEB` | C44                                | 3.93:1  | Yes          | No   |
| Light `#EBEBEB` | GitHub dark `#0d1117`              | 15.87:1 | Yes          | Yes  |
| Light `#EBEBEB` | GitHub dark muted `#151b23`        | 14.52:1 | Yes          | Yes  |
| Light `#EBEBEB` | Black `#000000`                    | 17.62:1 | Yes          | Yes  |
| Ink `#000000`   | GitHub dark `#0d1117`              | 1.11:1  | No           | No   |
| Light `#EBEBEB` | White, GitHub light `#ffffff`      | 1.19:1  | No           | No   |

C44 as text is marked "—": some grounds pass, but C44 is never a text color.

A passing ratio is not a permission: the artwork on C44 is always white
([artwork: colors](artwork.md#colors)).

C44 works as a graphic on every default and muted ground of the light and dark
themes of GitHub. On the muted ground of the dimmed theme, it falls just below
3:1. With red-weak vision, C44 looks darker; on dark grounds it falls below 3:1
in simulation. This is one more reason why C44 never carries information alone.
On the dark tab strips of browsers it falls below 3:1; this is accepted for the
favicon, which stays recognizable by its shape and hue
([0016](decisions/0016-applications-of-the-symbol.md)). A neutral artwork cannot
use one tone for both light and dark grounds, so it needs a dark and a light
variant. This is why the documentation files switch tone with the color scheme.

## Web Styling

Websites and rendered documentation follow Primer instead of the brand color
([0007](decisions/0007-web-styling-follows-primer.md)). The color set of a
website is decided when one needs it, based on Primer's functional colors. The
terminal palette of `simbo.de` belongs to the website, not to the brand, and
stays as it is ([0006](decisions/0006-website-palette-is-separate.md)).

The font stacks of websites are in [typography](typography.md#websites).
