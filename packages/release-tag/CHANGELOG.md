# @simbo/release-tag

## 1.2.1

### Patch Changes

- Updated dependencies [f1a14ee]
  - @simbo/git-refs@1.1.0

## 1.2.0

### Minor Changes

- a55eca6: Add the prerelease ID to the results of `parseVersion()` and
  `parseTag()`.

  - New field `prereleaseId` in `ParsedVersion` and `ParsedReleaseTag`: the
    first prerelease identifier if it is not numeric, else `undefined`, such as
    `beta` for `2.0.0-beta.1` and `undefined` for `1.2.3-0` or `1.2.3`.
  - The ID is not validated as an npm dist-tag; npm rejects dist-tags that are
    valid SemVer ranges, such as `v2`, and an ID such as `latest` would publish
    a prerelease to the default dist-tag.
  - `compareVersions()` takes the new type `ComparableVersion` with only
    `major`, `minor`, `patch` and `prerelease`, so version objects without
    `prereleaseId` still compare.

- a55eca6: Parse and compare versions with `semver`, the version parser of npm.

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

## 1.1.0

### Minor Changes

- 8230927: Add `compareVersions()` to compare two versions by SemVer 2.0.0
  precedence.

  - It compares major, minor and patch as numbers, then the prerelease
    identifiers by section 11 of the specification; a version without prerelease
    is higher than one with prerelease.
  - Build metadata is ignored, so `1.2.3` and `1.2.3+sha.5` are equal.
  - It returns `-1`, `0` or `1` and can be used as a compare function of
    `Array#sort()`.
  - It takes version strings and results of `parseVersion()`; an invalid version
    string throws a `ReleaseTagError` with the reason `invalid-version`.

## 1.0.1

### Patch Changes

- 1ab56dc: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

- Updated dependencies [1ab56dc]
  - @simbo/git-refs@1.0.1

## 1.0.0

### Major Changes

- 4e9a630: Add package `@simbo/release-tag` to build release tags from package
  name and version by a tag template, and to parse them back.

  - Templates with the placeholders `{name}`, `{slug}`, `{dir}` and `{version}`,
    such as `v{version}` (the default) or `{name}/v{version}`; `{version}`
    occurs exactly once, every other placeholder at most once, two placeholders
    are separated by text, the text has no characters that Git forbids in tags,
    and every tag of the template is a valid Git ref name.
  - `parseTag()` removes one leading `refs/tags/`, considers every way to split
    the tag, and accepts exactly one with valid values, so scoped names like
    `@scope/vue/v1.2.3` resolve and ambiguous tags fail with their candidates.
  - Versions are strict SemVer 2.0.0; prereleases fail unless `allowPrerelease`
    is set. The result has the SemVer parts and the package parts.
  - `formatTag()` validates like `parseTag()`, so every built tag parses again;
    both reject tags that `git check-ref-format` rejects, such as with `..`, by
    the rules of `@simbo/git-refs`; `parseTagTemplate()` and `parseVersion()`
    are exported as well.
  - Throws `TagTemplateError` and `ReleaseTagError` with a `reason`.

### Patch Changes

- Updated dependencies [4e9a630]
  - @simbo/git-refs@1.0.0
