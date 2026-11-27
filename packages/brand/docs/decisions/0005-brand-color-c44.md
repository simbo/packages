# 0005: Brand Color C44

- **Status:** accepted
- **Date:** 2026-11-15

## Context

The avatar is a grayscale ink drawing on a solid red ground. It is the most
visible element of the brand today and should connect to everything else.

## Decision

The only brand color is `#CC4444`, the ground of the avatar. Its name is
**C44**, the short form of its hex code. The brand refers to it by this name in
all documents, tokens, and file names.

Neutral tones, the full grayscale from black to white as in the avatar, support
C44. They are not brand colors.

C44, black, and white are never combined as three equal, flat areas, such as
stripes, bands, or any flag-like arrangement. In Germany this combination is
associated with the imperial and Nazi flags and is still used by the far right.

C44 appears as one area or one element; the neutral tones bring a range of
values instead of only the two extremes.

The brand color belongs to the identity only. It is used for the artwork, the
grounds of the avatar and the bot avatars, and brand graphics such as branded
social previews and the symbol in READMEs. C44 is never a user interface color:
not for buttons, links, highlights, or accents of a website. Web styling is
decided separately (see [0007](0007-web-styling-follows-primer.md)).

## Alternatives

- C44, black, and white as a set of three brand colors: carries the political
  association described above.

- C44 as the accent color of websites and interfaces: wears the color out and
  makes the brand look like a theme.

- A broader palette with secondary colors: weakens recognition and conflicts
  with the strict character of the brand.

- A different red tuned for screens: breaks the link to the avatar.

- A descriptive name such as "brand red": says less and ages with fashion.

## Consequences

C44 keeps its effect because it appears in few places. Its contrast is enough
for graphics on every default and muted ground of the light and dark themes of
GitHub and for text on some of them ([color](../color.md#contrast)). C44 is
still never used for text.

The artwork needs a dark and a light variant in neutral tones
([0018](0018-neutral-tones-of-the-artwork.md)).
