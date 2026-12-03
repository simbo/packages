---
'@simbo/package-json': minor
---

Add `getPackageArchiveName()`, which returns the file name that `pnpm pack`
gives the archive of a package version.

- A scope loses its `@` and its `/` becomes `-`: `@scope/name` at `1.2.3` is
  `scope-name-1.2.3.tgz`, `name` at `1.2.3` is `name-1.2.3.tgz`.
- Drops build metadata of the version, as `pnpm pack` does; `npm pack` keeps it.
- Takes any object with `name` and `version`, such as the result of
  `readPackageJson()`, and throws a `TypeError` if one of them is not a
  non-empty string.
