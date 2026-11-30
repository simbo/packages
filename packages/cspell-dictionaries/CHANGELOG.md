# @simbo/cspell-dictionaries

## 1.0.0

### Major Changes

- c2dee8c: Add package `@simbo/cspell-dictionaries` with shared CSpell
  dictionaries.

  - A CSpell extension to import, with three dictionaries: `simbo-names` for
    names of people, products, fonts, and packages, `simbo-terms` for ordinary
    English words and widespread technical terms, and `simbo-abbreviations`.
  - Also enables the dictionaries `fonts` and `fullstack` that come with CSpell
    for all files.
  - Contains the words of `@simbo/cspell-config` plus `Sindre`, `Sorhus`, and
    `unscanned`, except those that CSpell already knows in all files: `Fira`,
    `Futura`, `Grotesk`, `Noto`, `Tauri`, `CMYK`, `RGB`, `TBD`, and `WCAG`.
  - Its tests check the order of the dictionaries, that no word is in two of
    them, and that CSpell picks them up.
