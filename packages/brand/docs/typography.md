# Typography

> **Status:** Accepted.  
> Decided in [0007](decisions/0007-web-styling-follows-primer.md) for the web
> and in [0022](decisions/0022-typography-for-brand-graphics.md) for graphics.

## Typefaces by Medium

| Medium                              | Text                | Code                |
| ----------------------------------- | ------------------- | ------------------- |
| Websites and rendered documentation | Primer's sans stack | Primer's mono stack |
| Graphics, such as social previews   | Source Sans 3       | Fira Code           |
| Documents and slides                | Source Sans 3       | Fira Code           |

The wordmark is artwork, never set from a typeface.

## Websites

Websites load no brand typeface. They use the font stacks of Primer
([0007](decisions/0007-web-styling-follows-primer.md)) without the web fonts
that GitHub loads for itself, Mona Sans VF and Noto Sans Backtick Fix:

```css
--fontStack-sansSerif:
  -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial,
  sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji';
--fontStack-monospace:
  ui-monospace, SFMono-Regular, SF Mono, Menlo, Consolas, Liberation Mono,
  monospace;
```

## Source Sans 3

| Weight   | Use                                                                          |
| -------- | ---------------------------------------------------------------------------- |
| Bold     | Titles on slides and in graphics other than social previews                  |
| Semibold | Headings in documents, emphasis, names in social previews and branded titles |
| Regular  | Running text, captions, table cells                                          |

- Titles are set tight: line height 1.05 to 1.1, letter spacing −1%.

- Running text gets a line height of 1.4 to 1.5 and at most about 75 characters
  per line.

- Tables use tabular figures, so numbers align.

- Text on C44 is white (4.69:1); C44 itself is never a text color
  ([color](color.md)).

## Fira Code

- Fira Code sets code, commands, file names, and values, never running text.

- Ligatures stay on: `=>`, `!==`, and `->` read as one sign, in generated
  graphics as well ([graphics](graphics.md#build)).

- Code blocks use Regular; code that stands alone in a graphic uses Medium.

## Sources

Both typefaces are under the SIL Open Font License. The weights of
[0022](decisions/0022-typography-for-brand-graphics.md) are in
[`fonts/`](../fonts/), unchanged and with their license: Source Sans 3 version
`3.052` and Fira Code version `6.002`, from release `6.2`. The files of the
brand contain the text as outlines only.

Other formats of these weights, such as web fonts, come from the official
sources: the
[Source Sans 3 repository](https://github.com/adobe-fonts/source-sans) and the
[Fira Code repository](https://github.com/tonsky/FiraCode).
