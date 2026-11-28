---
'packages-changelog': patch
---

Add the brand as the workspace `packages/brand`.

- New layer `assets` for packages of files, which may depend on `config` and
  `core`; `lib` and `cli` may depend on it.

- Prettier skips the brand's SVG files and fonts, the API docs leave out the
  brand, which has no code API, and coverage includes its `lib/`, `kit/`, and
  `source/` folders.

- The package checks, in CI too, also run the check of generated files for
  packages that have one, such as the brand.

- The license section of the README names the licenses of single packages; the
  changelog package points to the license of the repository.

- The rules for assistants keep the private background of the owner out of the
  whole repository.
