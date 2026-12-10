---
'@simbo/release-tag': minor
---

Parse and compare versions with `semver`, the version parser of npm.

- `parseVersion()` and `parseTag()` use `semver.parse()` and still reject a
  leading `v` or `=` and surrounding whitespace.
- `compareVersions()` compares with `semver` and no longer has its own
  precedence rules.
- New runtime dependency `semver`.

Versions with more than 256 characters now fail with `invalid-version`, as in
npm. Numeric prerelease identifiers beyond `Number.MAX_SAFE_INTEGER` compare
like in npm and no longer exactly, so `1.0.0-9007199254740993` and
`1.0.0-9007199254740992` are equal. `compareVersions()` now also validates
version parts and throws `invalid-version` if they form no valid version.
