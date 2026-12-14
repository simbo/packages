# @simbo/cspell-dictionaries

## 1.5.0

### Minor Changes

- beb92f0: Add `LFS`, the Large File Storage of Git LFS, to the dictionary of
  abbreviations.

## 1.4.0

### Minor Changes

- f5995b5: Add `LFS`, the Git Large File Storage, to the dictionary of
  abbreviations.

## 1.3.0

### Minor Changes

- 4e9a630: Add words that projects using `@simbo/cspell-config` need.

  - `ATX`, the Markdown heading style with `#`, `SARIF`, the Static Analysis
    Results Interchange Format, and `SCP`, the Secure Copy Protocol of SCP-like
    Git URLs, to the dictionary of abbreviations.
  - `OpenSSF`, the Open Source Security Foundation, and `rhysd`, the author of
    actionlint, to the dictionary of names.

## 1.2.1

### Patch Changes

- 90d5b2a: Declare `sideEffects`, so that bundlers can drop the modules of the
  package that are not used, also for packages that run in Node.js.

  - Libraries and configurations declare `sideEffects: false`; none of their
    modules changes global state when it is imported.
  - CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
    loaded.

## 1.2.0

### Minor Changes

- 3ae5e70: Add `unredacted` to the terms.

## 1.1.0

### Minor Changes

- ec9697a: Add `EXIF`, the metadata format of images, to the dictionary of
  abbreviations.

## 1.0.2

### Patch Changes

- f6fc00e: Mention `@simbo/cspell-config` in the README.

  - `@simbo/cspell-config` imports the dictionaries, so projects that use it
    need nothing else.
  - Installing the package is only needed without `@simbo/cspell-config`.

## 1.0.1

### Patch Changes

- 111f4e5: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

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
