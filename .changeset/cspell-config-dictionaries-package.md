---
'@simbo/cspell-config': minor
---

Import the dictionaries from the new package `@simbo/cspell-dictionaries`.

- The dictionaries `simbo-words` and `simbo-abbreviations` keep their names and
  now come from `@simbo/cspell-dictionaries`, a dependency of this package.
  Projects need no further package.
- They know the new words `Sindre`, `Sorhus`, and `unscanned`.
- The package no longer ships the folder `dictionaries/`.
- README: new section "Dictionaries".
