---
'@simbo/cspell-config': minor
---

Import the dictionaries from the new package `@simbo/cspell-dictionaries`.

- The dictionaries now come from `@simbo/cspell-dictionaries`, a dependency of
  this package. Projects need no further package.
- `simbo-words` is split into `simbo-names` and `simbo-terms`;
  `simbo-abbreviations` keeps its name. Only a configuration that refers to
  `simbo-words` by name needs to use the new names.
- They know the new words `Sindre`, `Sorhus`, and `unscanned`, and the
  dictionaries `fonts` and `fullstack` that come with CSpell are now enabled for
  all files.
- The package no longer ships the folder `dictionaries/`, and the tests of the
  dictionaries moved to `@simbo/cspell-dictionaries`.
- README: new section "Dictionaries".
