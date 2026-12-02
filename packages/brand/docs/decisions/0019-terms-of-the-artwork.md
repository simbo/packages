# 0019: Terms of the Artwork

- **Status:** accepted
- **Date:** 2026-11-21

## Context

The brand guide called the symbol, the wordmark, and the lockup together "the
mark". The same word stood for the symbol alone in some texts, for the lockup as
the maker's mark in others, and for the signs of other brands in the references.
Reviews kept finding places where it was unclear which part was meant. The brand
is used mostly by developers, who need terms that say exactly what to take.

## Decision

**Parts:** The symbol is the sign alone, without text. The wordmark is the drawn
name `simbo`. The lockup is the symbol and the wordmark side by side. A text
names the part it means.

**Whole:** Where all three are meant, the term is "artwork": the folder
`artwork/`, the page [artwork](../artwork.md), and the tokens `color.artwork.*`.

**Mark:** The word appears only in "maker's mark", the role of the lockup that
explains its intent. It also appears in names and descriptions of signs of
others, such as similar marks and the references. "Trademark" appears only in
its legal sense, never as a name for the artwork.

## Alternatives

- "Mark" for the whole, as before: the usual term in design, but it stood for
  three different things.

- "Logo" for the whole: widely understood, but used for the symbol, the lockup,
  or both alike, and so too vague for rules.

- "Logo" for the lockup and "symbol" for the sign alone: common in brand guides,
  but it leaves no term for the whole.

## Consequences

The folder, the guide page, the tokens, and four decision records were renamed
before the first release, while that cost nothing. The
[glossary](../glossary.md) defines artwork, the maker's mark, and every part.
