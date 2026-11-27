# 0006: Website Palette Stays Separate

- **Status:** accepted
- **Date:** 2026-11-15

## Context

`simbo.de` uses a terminal color palette, such as `--terminal-red: #be4535`. Its
red is close to, but not equal to, the brand color C44.

## Decision

The terminal palette belongs to the website, not to the brand. It stays
unchanged and is not aligned with C44 ([0005](0005-brand-color-c44.md)). The
brand has no reference to terminals or code (see
[0003](0003-timeless-and-neutral.md)).

## Alternatives

Aligning the website red with C44 would tie the brand to the current website
design. Making the terminal palette part of the brand would contradict the
timeless and neutral brand.

## Consequences

Two similar reds coexist on `simbo.de`. Brand elements on the website use the
brand tokens; the terminal content keeps its own palette.
