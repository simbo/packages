# 0016: Applications of the Symbol

- **Status:** accepted
- **Date:** 2026-11-16

## Context

The symbol ([0015](0015-symbol-a-disc-cut-and-shifted.md)) was tested on circles
and squares, on light, dark, and C44 grounds, from 128 to 16px. It was also
tested in mock contexts such as browser tabs, profile headers, feeds, and home
screens. Principle 9 of the [references](../references.md) first named "a C44
ground, such as a circle" as the way to relate the symbol to the avatar. For
this symbol, a circle is the failure case.

## Decision

The symbol never stands in a designed circle. White on a C44 circle reads as a
prohibition sign, and in any circle the ground between the halves and the edge
forms two crescents that seem to rotate. This narrowed the example in principle
9, which now names an app icon; the principle itself stays.

- **Containers:** squares or rounded squares. In an app icon the disc is half
  the side, on C44 with a white symbol.

- **Round crops:** A platform that crops round gets a version in the artwork's
  own tones, `#EBEBEB` on black, with the disc at 0.45 of the side. A white
  symbol on C44 is never given to a surface that may crop round. Avatars of
  GitHub organizations count as square surfaces, since GitHub shows them with
  rounded corners; round crops by other tools are accepted.

- **Favicon:** the symbol free-standing in C44, without a container.

- **Next to the wordmark:** The symbol stands free, without a container.

- **Colors:** The neutral tones are decided in
  [0018](0018-neutral-tones-of-the-artwork.md). C44 is used for the symbol and
  the lockup where they stand alone, such as the favicon and the symbol in
  READMEs; in the app icon, C44 is the ground. It is also used in fully branded
  surroundings, such as a branded website or slide, but never in generic or
  independent ones. The one exception is the icons of the symbol that a generic
  website inherits ([0024](0024-brand-architecture.md)). The artwork on C44 is
  white, never dark gray.

**Misuse:** mirroring, rotating, outlining, a second color for one half, a
circle as container, animating the halves in a loop, and showing the symbol as a
capsule or pill. The full list is in [artwork: misuse](../artwork.md#misuse).

Motion, if any, is a single opening of the disc along the cut.

For physical production below about 10mm, the 90° corners may get a small
radius, about 0.1mm, in production files only; the proof decides.

## Alternatives

- Circles in which the disc fills at most 60% of the diameter: weakens the
  crescents, but does not remove the figure, and a C44 circle stays a
  prohibition sign.

- Neutral circles only: possible, but a second rule for a container that rounded
  squares replace without loss.

- A favicon in ink with a dark-mode variant through `prefers-color-scheme`: ICO
  and PNG fallbacks and several browsers ignore it. C44 reaches 4.69:1 on white
  and 4.04:1 on `#0d1117`. On dark tab strips C44 drops below 3:1; the symbol
  stays recognizable by its shape and hue at small sizes, and one file without a
  dark variant is worth that.

## Consequences

The avatar stays the image where a person is shown; the symbol stands for the
work. Which of the two appears where is decided in
[0023](0023-avatar-artwork-and-bots.md).

The favicon ships at 32 and 48px and as SVG. Browsers render it at 16px on
low-density screens, where the symbol falls slightly below its minimum height;
this is accepted.
