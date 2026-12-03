---
'@simbo/release-tag': minor
---

Add `compareVersions()` to compare two versions by SemVer 2.0.0 precedence.

- It compares major, minor and patch as numbers, then the prerelease identifiers
  by section 11 of the specification; a version without prerelease is higher
  than one with prerelease.
- Build metadata is ignored, so `1.2.3` and `1.2.3+sha.5` are equal.
- It returns `-1`, `0` or `1` and can be used as a compare function of
  `Array#sort()`.
- It takes version strings and results of `parseVersion()`; an invalid version
  string throws a `ReleaseTagError` with the reason `invalid-version`.
