---
'@simbo/changelog-utils': minor
---

Ignore headings in HTML comments when finding a changelog section, as already
done for fenced code blocks.

- HTML comments follow CommonMark HTML blocks of type 2: they start with `<!--`
  after up to three spaces of indentation and end with the first line that
  contains `-->`; an unclosed comment runs to the end of the changelog.
- A commented out version heading no longer counts as a section, so it neither
  returns wrong release notes nor causes a `duplicate` error.
- `<!--` in a fenced code block is code, and a fence in a comment is part of the
  comment.
- Comments in a section stay in its body; a section with only comments is not
  empty.
