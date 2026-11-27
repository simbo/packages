# 0002: Avatar Stays as It Is

- **Status:** accepted
- **Date:** 2026-11-15

## Context

The avatar is a comic-like ink drawing of Simon Lepel's head in grayscale, cut
out in front of a solid C44 ground, in square and round crops. It fails where it
gets too small or where a portrait does not fit.

## Decision

The avatar stays as it is. A separate symbol with its lockup complements it for
the places where it does not work and never competes with it.

The standard avatar is 512px, square and round: its lines are stronger and
calmer than in a larger render scaled down. Most platforms show avatars at about
that size or smaller. A large version of 2048px, square and round, serves
speaker profiles, press, print, and large displays.

Websites get web versions of 128 to 1024px in AVIF, WebP, and PNG, square and
round, each made from its own export. Favicons and a touch icon of the avatar
serve pages with a direct relation to the owner as a person; every other page
uses the icons of the symbol ([0023](0023-avatar-artwork-and-bots.md)). The
files are listed in the [avatar guide](../avatar.md).

## Alternatives

- Redraw the avatar to work at small sizes: loses the character of the drawing.

- Replace the avatar with the symbol: loses the personal face of the brand.

- The 512px file as the only size: too small for print and large displays, and
  scaling it up makes it soft.

- A large render with the lines of the 512px version: needs a reworked drawing.

## Consequences

The brand needs clear rules for when to use the avatar and when to use the
artwork. The symbol must work at sizes where the avatar fails, such as favicons.
