---
'packages-changelog': patch
---

Add the brand as the workspace `packages/brand`.

- New layer `assets` for packages of files, which may depend on `config` and
  `core`; `lib` and `cli` may depend on it.

- Formatting, API docs, and coverage take the brand's generated files, missing
  API, and source folders into account.

- The license section of the README names the licenses of single packages.

- The rules for assistants keep the private background of the owner out of the
  whole repository.
