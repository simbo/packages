# 0007: Web Styling Follows Primer

- **Status:** accepted
- **Date:** 2026-11-15

## Context

Most of the work lives on GitHub, and a website or rendered documentation may
need a color set and font stacks at some point. The brand color is reserved for
the identity ([0005](0005-brand-color-c44.md)), so web styling needs its own
basis.

## Decision

Web styling follows [Primer](https://primer.style), GitHub's design system.

**Font stacks:** `--fontStack-sansSerif` and `--fontStack-monospace` from
`@primer/primitives` `11.10.0`, without the web fonts that GitHub loads for
itself, and listed in [typography](../typography.md#websites).

**Color set:** decided when a website needs one, based on Primer's functional
colors. C44 is not part of it.

Projects install Primer as a dependency and build only the parts they need, so
they ship no more than they use.

Brand graphics, documents, and slides have typefaces of their own
([0022](0022-typography-for-brand-graphics.md)); websites do not load them.

## Alternatives

- Defining a grayscale of its own and light and dark themes now: designs an
  interface before one is needed.

- Plain system font stacks: close to Primer, but loses the consistency with the
  place where most of the work is seen.

- Brand fonts for websites: adds licenses and loading for little gain.

- Copying Primer's values by hand: drifts from the source and makes updates
  manual.

## Consequences

Websites look at home next to GitHub without carrying the brand color in their
interface. Primer reflects the design of its time; new major versions are
adopted deliberately, not automatically.

A small design framework on top of Primer may later give all projects a common
base; the [roadmap](../roadmap.md#beyond-this-repository) lists it beyond this
repository.

The terminal palette of `simbo.de` stays separate
([0006](0006-website-palette-is-separate.md)).
