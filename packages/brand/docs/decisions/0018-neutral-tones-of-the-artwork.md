# 0018: Neutral Tones of the Artwork

- **Status:** accepted
- **Date:** 2026-11-16

## Context

The artwork is complete in one neutral color
([0004](0004-references-for-the-artwork.md)) and needs a dark tone for light
grounds and a light tone for dark grounds. [`docs/color.md`](../color.md) left
them open: the neutral tones are the grayscale "as in the avatar", with black
and white as its ends. The exploration files used Primer's text colors `#1f2328`
and `#e6edf3` for previews only. They are tinted blue, belong to web styling
([0007](0007-web-styling-follows-primer.md)), and change with Primer.

An independent review measured the published avatar: it is neutral gray with no
tint, its darkest tone is black, its common light tone `#EBEBEB`, and it holds
no white.

## Decision

Ink and light are measured from the avatar; white is a role of its own:

| Name  | Hex       | Use                                                    | Print                                            |
| ----- | --------- | ------------------------------------------------------ | ------------------------------------------------ |
| Ink   | `#000000` | Artwork on light grounds                               | K100, Pantone Black C                            |
| Light | `#EBEBEB` | Artwork on dark grounds                                | Not printed; white ink, foil, or blind embossing |
| White | `#FFFFFF` | Artwork on C44, on pictures, and on dark print grounds | Paper white or white ink                         |

White is a role of its own: `#EBEBEB` on C44 reads as a dull gray and reaches
only 3.93:1; white reaches 4.69:1.

The lockup stays in one color.

The documentation files of the artwork use ink and light, not Primer's tones.

On mid-tone grounds, the artwork takes the tone with the highest contrast, at
least 3:1. On pictures, such as photos, illustrations, or multicolored graphics,
it takes ink, light, or white, whichever fits the picture, at least 3:1.

## Alternatives

- Black and white only: the fewest tones, but a white symbol on `#0d1117` glows
  above the text of the page, and the brand shows only the two extremes.

- Neutral equivalents of Primer, `#232323` and `#ECECEC`: closest to the earlier
  look, but borrowed from a web design system of its time, and a near-black
  prints as a screened tint.

- Warm grays from the traced avatar, `#1F1B1B` and `#EFEAEA`: tie the grays to
  C44. But they come from a warm tint that the black-and-white filter of the
  avatar removed, and look brownish next to `#0d1117`.

- Primer's `#1f2328` and `#e6edf3`: never decided, tinted, and tied to web
  styling.

## Consequences

Black is the same on screen and in every printing, stamping, and engraving
process. On light grounds the artwork stands a step darker than GitHub's text
and looks heavier than in the previews.

`#EBEBEB` on dark grounds keeps the brightness of Primer's light text without
its tint.

No print is planned; the [print notes](../artwork.md#print) prepare the colors
and sizes for print without a check on paper.
