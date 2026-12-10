# Release Tag

📦 [**`@simbo/release-tag`**](https://npmjs.com/package/@simbo/release-tag)

Build release tags from a package name and version by a tag template, such as
`{name}/v{version}`, and parse them back into their parts.

Made for release workflows that tag packages, in a single package or a monorepo,
and must not guess what a tag means: every tag has exactly one valid reading, or
parsing fails.

## Features

- Templates with the placeholders `{name}`, `{slug}`, `{dir}` and `{version}`,
  such as `v{version}`, `{name}/v{version}` or `{dir}@{version}`

- Strict SemVer 2.0.0 versions, parsed and compared by
  [`semver`](https://npmjs.com/package/semver) like npm, without a leading `v`
  or `=`

- Considers every way to split a tag, so that scoped names like
  `@scope/vue/v1.2.3` resolve, and fails on tags that can be read in more than
  one way

- Refuses prereleases unless allowed

- `formatTag()` validates like `parseTag()`, so every built tag parses again

- Every built or parsed tag is a valid Git tag name, by the rules of
  `git check-ref-format` from
  [`@simbo/git-refs`](https://npmjs.com/package/@simbo/git-refs)

- No Git and no file system at runtime

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`.

## Installation

Install `@simbo/release-tag` from the npm registry:

```bash
npm i @simbo/release-tag
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_release-tag/).

```ts
import { formatTag, parseTag, parseTagTemplate } from '@simbo/release-tag';

const template = parseTagTemplate('{name}/v{version}');

formatTag(template, { name: '@scope/name', version: '1.2.3' });
// '@scope/name/v1.2.3'

parseTag(template, 'refs/tags/@scope/name/v1.2.3');
// {
//   tag: '@scope/name/v1.2.3',
//   version: '1.2.3', major: 1, minor: 2, patch: 3,
//   prerelease: undefined, prereleaseId: undefined, build: undefined,
//   isPrerelease: false,
//   name: '@scope/name', slug: 'name', dir: undefined,
// }

parseTag('v{version}', 'v1.2.3-beta.1', { allowPrerelease: true });
```

Both functions take a template string or the result of `parseTagTemplate()`.
`parseVersion()` parses a version without prefix into the same version parts.

### Prerelease ID

`prereleaseId` is the first prerelease identifier if it is not numeric, else
`undefined`. It names the prerelease channel, for example to publish to an npm
dist-tag of the same name:

| Version              | `prerelease` | `prereleaseId` |
| -------------------- | ------------ | -------------- |
| `1.2.3`              | `undefined`  | `undefined`    |
| `2.0.0-beta.1`       | `beta.1`     | `beta`         |
| `2.0.0-rc`           | `rc`         | `rc`           |
| `1.2.3-0`            | `0`          | `undefined`    |
| `1.2.3-1.beta`       | `1.beta`     | `undefined`    |
| `2.0.0-beta.1+sha.5` | `beta.1`     | `beta`         |

The ID is not validated as an npm dist-tag, so check it before publishing with
it: npm rejects dist-tags that are valid SemVer ranges, such as `v2`, and an ID
such as `latest` would publish a prerelease to the default dist-tag.

### Comparing Versions

`compareVersions()` compares two versions by their precedence, as defined in
section 11 of the SemVer 2.0.0 specification. It returns `-1` if the first
version is lower, `1` if it is higher, and `0` if both are equal, so it can sort
versions:

```ts
import { compareVersions } from '@simbo/release-tag';

compareVersions('1.0.0-beta.11', '1.0.0-beta.2'); // 1
compareVersions('1.2.3', '1.2.3+sha.5'); // 0

['1.0.0', '1.0.0-rc.1', '1.0.0-alpha'].toSorted(compareVersions);
// ['1.0.0-alpha', '1.0.0-rc.1', '1.0.0']
```

- Major, minor and patch are compared as numbers.
- A version without prerelease is higher than one with prerelease.
- Prerelease identifiers are compared in order: numeric identifiers as numbers,
  alphanumeric ones in ASCII order, and numeric identifiers are lower than
  alphanumeric ones. If all identifiers of the shorter list are equal, it is
  lower.
- Build metadata is ignored.
- Like npm, numeric identifiers beyond `Number.MAX_SAFE_INTEGER` are not
  compared exactly.

It takes version strings and version parts with `major`, `minor`, `patch` and
`prerelease`, such as results of `parseVersion()`. An invalid version string, or
parts that form no valid version, throw like `parseVersion()`.

### Templates

| Placeholder | Value                                                     | Valid values                                        |
| ----------- | --------------------------------------------------------- | --------------------------------------------------- |
| `{name}`    | The npm package name with an optional scope               | An optional `@scope/`, then a slug                  |
| `{slug}`    | The package name without scope, derived from `{name}`     | `^[a-z0-9][a-z0-9._-]*$`                            |
| `{dir}`     | The workspace folder                                      | `^[a-z0-9][a-z0-9._-]*$`                            |
| `{version}` | The version without prefix; a `v` belongs to the template | SemVer 2.0.0, safe integers, at most 256 characters |

Everything else in a template is literal text. The default template is
`v{version}`. A template is valid if:

- `{version}` occurs exactly once, every other placeholder at most once;
- two placeholders are separated by literal text;
- braces are balanced and every placeholder is known;
- the literal text has no characters that Git forbids in tag names: spaces,
  control characters, `~ ^ : ? * [ \` and `..`;
- its tags are valid Git ref names: no leading or trailing `/`, no `//`, no
  trailing `.`, and no path component that starts with `.` or ends with `.lock`,
  such as in `{version}/` or `{name}/.v{version}`.

If a template contains both `{name}` and `{slug}`, the slug must be the name
without scope.

### Parsing

`parseTag()` trims the tag and removes one leading `refs/tags/`. Names that Git
does not allow as tags fail, and so do other refs such as `refs/heads/main`,
unless they match the template as a tag name, such as `refs/v1.2.3` for a
package named `refs`. It considers every way to split the tag into the segments
of the template and keeps the splits whose values are all valid:

- none: the tag does not match; if only one value is invalid, the error names
  it;
- more than one: the tag is ambiguous, and the error lists the candidates;
- exactly one: the result.

A prerelease fails unless `allowPrerelease` is `true`. Build metadata is
accepted. Parts that the template does not contain are `undefined`; `slug` is
derived from `name` if the template has no `{slug}`.

### Errors

An invalid template throws a `TagTemplateError` with the template as `format`
and a `reason`: `empty`, `unbalanced-braces`, `unknown-placeholder`,
`missing-version`, `duplicate-placeholder`, `adjacent-placeholders`,
`forbidden-character` or `invalid-ref`.

An invalid tag, version or part throws a `ReleaseTagError` with a `reason`:
`empty`, `not-a-tag`, `no-match`, `invalid-value`, `invalid-version`,
`ambiguous`, `prerelease`, `missing-value`, `inconsistent-slug` or
`invalid-ref`. Depending on the reason, it holds the `tag`, the `part` and its
`value`, and the `candidates` of an ambiguous tag.

```ts
import { parseTag, ReleaseTagError } from '@simbo/release-tag';

try {
  parseTag('{name}/v{version}', tag);
} catch (error) {
  if (error instanceof ReleaseTagError && error.reason === 'prerelease') {
    // skip prereleases
  }
}
```

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
