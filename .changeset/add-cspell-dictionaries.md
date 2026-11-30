---
'@simbo/cspell-dictionaries': major
---

Add package `@simbo/cspell-dictionaries` with shared CSpell dictionaries.

- `simbo-words` with ordinary English words and widespread technical terms, and
  `simbo-abbreviations` with abbreviations, as a CSpell extension to import.
- Also enables the dictionaries `fonts` and `fullstack` that come with CSpell
  for all files.
- Contains the words of `@simbo/cspell-config` plus the new words `Sindre`,
  `Sorhus`, and `unscanned`, except those that CSpell already knows: `Fira`,
  `Futura`, `Grotesk`, `Noto`, `Tauri`, `Turborepo`, `CMYK`, `RGB`, `TBD`, and
  `WCAG`.
- Its tests check the order of both dictionaries and that CSpell picks them up.
