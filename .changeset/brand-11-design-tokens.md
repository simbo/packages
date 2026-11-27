---
'@simbo/brand': minor
---

Add the design tokens as the single source of the brand's values.

- One file, `tokens/simbo-brand.tokens.json`, in the W3C DTCG format. It holds
  the brand color, the colors of the artwork, and the minimum sizes of the
  symbol, the lockup, the branded titles, and the avatar.

- Values only, under the MIT license; tools that read DTCG turn them into the
  code a project needs.

- The builds of the artwork and the graphics, the checks of the avatar and bot
  exports, and the tests read the same file. The guides and the artwork cannot
  drift apart.
