---
'@simbo/release-tag': minor
---

Add the prerelease ID to the results of `parseVersion()` and `parseTag()`.

- New field `prereleaseId` in `ParsedVersion` and `ParsedReleaseTag`: the first
  prerelease identifier if it is not numeric, else `undefined`, such as `beta`
  for `2.0.0-beta.1` and `undefined` for `1.2.3-0` or `1.2.3`.
- The ID is not validated as an npm dist-tag; npm rejects dist-tags that are
  valid SemVer ranges, such as `v2`.
- Code that builds `ParsedVersion` objects itself, for example for
  `compareVersions()`, needs to set the new field.
