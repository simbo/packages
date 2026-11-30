---
'@simbo/cspell-dictionaries': major
---

Add package `@simbo/cspell-dictionaries` with the dictionaries of
`@simbo/cspell-config`.

- `simbo-words` with ordinary English words and widespread technical terms, and
  `simbo-abbreviations` with abbreviations, as a CSpell extension to import.
- Moved from `@simbo/cspell-config`, with the new words `Sindre`, `Sorhus`, and
  `unscanned`.
- Its tests check the order of both dictionaries and that CSpell picks them up.
