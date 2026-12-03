---
'@simbo/find-up-package': major
---

Remove the normalization of the found `package.json`.

- The option `normalize` is gone; `findUpPackage()` always returns the
  `package.json` as it is.
- The types `PackageNormalized`, `PackageJsonNormalized`, `NormalizeOptions`,
  `OptionsWithNormalize` and `OptionsWithoutNormalize` are removed.
- The dependency on `normalize-package-data` is dropped. Bundlers emitted its
  dynamic import as a chunk with `lru-cache` and the `spdx-*` data, even where
  it never ran.

Migration: remove `normalize` from the options and replace the removed types
with `Package` and `PackageJson`. There is no replacement for the normalization;
validate the fields you rely on yourself.
