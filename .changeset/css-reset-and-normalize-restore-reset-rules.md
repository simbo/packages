---
'css-reset-and-normalize': patch
---

Restore reset rules of version 2 that version 3 dropped.

- Table rows and cells align on the baseline instead of the middle, and cells
  have no padding.
- `th`, `cite`, `dfn`, `i`, and `var` take the font style and weight of their
  context, so table headers are no longer bold and the others no longer italic.
- `html` has `touch-action: manipulation` again, which disables the zoom on
  double tap; pinch zoom stays.
- Inline frames have no border.
- `abbr[title]` shows the help cursor, and its dotted underline is not
  interrupted by descenders.
- The comment on form controls states that they take the line height of their
  context.
