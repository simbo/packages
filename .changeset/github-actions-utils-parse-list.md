---
'@simbo/github-actions-utils': minor
---

Add `parseList()` to read a multi-line input as a list, one value per line.

- Each line is trimmed, and empty lines, also lines of only whitespace, are
  dropped; lines end with `\n`, `\r\n`, or `\r`.
- Duplicates and the order of the lines are kept; an empty or unset input
  returns an empty array.
- The package description and keywords mention list inputs.
