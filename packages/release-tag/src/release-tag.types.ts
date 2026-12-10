/**
 * A placeholder of a tag template.
 *
 * - `name`: the npm package name with an optional scope, such as `@scope/name`
 * - `slug`: the package name without scope, such as `name`
 * - `dir`: the workspace folder, such as `name`
 * - `version`: the SemVer 2.0.0 version without prefix, such as `1.2.3`
 */
export type TagPlaceholder = 'name' | 'slug' | 'dir' | 'version';

/**
 * A segment of a tag template: literal text or a placeholder.
 */
export type TagTemplateSegment =
  | { readonly type: 'literal'; readonly value: string }
  | { readonly type: 'placeholder'; readonly name: TagPlaceholder };

/**
 * A validated tag template, as returned by `parseTagTemplate()`.
 */
export interface TagTemplate {
  /**
   * The template as written, such as `{name}/v{version}`.
   */
  readonly format: string;

  /**
   * The segments in order. Two placeholders are always separated by a literal.
   */
  readonly segments: readonly TagTemplateSegment[];

  /**
   * The placeholders that the template contains.
   */
  readonly placeholders: ReadonlySet<TagPlaceholder>;
}

/**
 * The parts to build a tag from. Only the parts that the template contains are
 * needed; `slug` is derived from `name` if it is missing.
 */
export interface ReleaseTagParts {
  /**
   * The npm package name with an optional scope.
   */
  name?: string;

  /**
   * The package name without scope.
   */
  slug?: string;

  /**
   * The workspace folder.
   */
  dir?: string;

  /**
   * The SemVer 2.0.0 version without prefix.
   */
  version: string;
}

/**
 * The parts of a SemVer 2.0.0 version.
 */
export interface ParsedVersion {
  /**
   * The full version, such as `1.2.3-beta.1+sha.5`.
   */
  version: string;

  /**
   * The major version.
   */
  major: number;

  /**
   * The minor version.
   */
  minor: number;

  /**
   * The patch version.
   */
  patch: number;

  /**
   * The prerelease identifiers, such as `beta.1`, or `undefined`.
   */
  prerelease: string | undefined;

  /**
   * The prerelease ID: the first prerelease identifier if it is not numeric,
   * else `undefined`, such as `beta` for `2.0.0-beta.1` and `undefined` for
   * `1.2.3-0` or `1.2.3`.
   *
   * It is meant for npm dist-tags, but not validated as one: npm rejects
   * dist-tags that are valid SemVer ranges, such as `v2`, and an ID such as
   * `latest` would publish a prerelease to the default dist-tag.
   */
  prereleaseId: string | undefined;

  /**
   * The build metadata, such as `sha.5`, or `undefined`.
   */
  build: string | undefined;

  /**
   * Whether the version has prerelease identifiers.
   */
  isPrerelease: boolean;
}

/**
 * The parts of a version that `compareVersions()` needs, such as the result of
 * `parseVersion()`.
 */
export type ComparableVersion = Pick<ParsedVersion, 'major' | 'minor' | 'patch' | 'prerelease'>;

/**
 * The parts of a parsed release tag.
 */
export interface ParsedReleaseTag extends ParsedVersion {
  /**
   * The tag without a leading `refs/tags/`.
   */
  tag: string;

  /**
   * The package name, or `undefined` if the template has no `{name}`.
   */
  name: string | undefined;

  /**
   * The package name without scope: the value of `{slug}`, else derived from
   * `{name}`, else `undefined`.
   */
  slug: string | undefined;

  /**
   * The workspace folder, or `undefined` if the template has no `{dir}`.
   */
  dir: string | undefined;
}

/**
 * The options of `parseTag()`.
 */
export interface ParseTagOptions {
  /**
   * Whether to accept versions with prerelease identifiers, such as
   * `1.2.3-beta.1`.
   *
   * @default false
   */
  allowPrerelease?: boolean;
}

/**
 * Why a tag template is invalid.
 *
 * - `empty`: the template is empty
 * - `unbalanced-braces`: a `{` without `}`, or the other way round
 * - `unknown-placeholder`: a placeholder other than `{name}`, `{slug}`, `{dir}` and `{version}`
 * - `missing-version`: no `{version}`
 * - `duplicate-placeholder`: a placeholder occurs more than once
 * - `adjacent-placeholders`: two placeholders without literal text between them
 * - `forbidden-character`: literal text that Git does not allow in a tag name
 * - `invalid-ref`: the tags of the template are no valid Git ref names, such as
 *   with a trailing `/` or a path component that starts with `.`
 */
export type TagTemplateErrorReason =
  | 'empty'
  | 'unbalanced-braces'
  | 'unknown-placeholder'
  | 'missing-version'
  | 'duplicate-placeholder'
  | 'adjacent-placeholders'
  | 'forbidden-character'
  | 'invalid-ref';

/**
 * Why a tag, a version or tag parts are invalid.
 *
 * - `empty`: the tag is empty
 * - `not-a-tag`: a ref other than `refs/tags/…`, such as a branch
 * - `no-match`: the tag does not match the template
 * - `invalid-value`: a part, other than the version, has invalid characters
 * - `invalid-version`: the version is not a SemVer 2.0.0 version
 * - `ambiguous`: the tag can be split into valid parts in more than one way
 * - `prerelease`: the version is a prerelease, which is not allowed
 * - `missing-value`: `formatTag()` misses a part that the template contains
 * - `inconsistent-slug`: `slug` is not `name` without scope
 * - `invalid-ref`: the tag is no valid Git ref name, such as with `..`
 */
export type ReleaseTagErrorReason =
  | 'empty'
  | 'not-a-tag'
  | 'no-match'
  | 'invalid-value'
  | 'invalid-version'
  | 'ambiguous'
  | 'prerelease'
  | 'missing-value'
  | 'inconsistent-slug'
  | 'invalid-ref';

/**
 * The details of a `ReleaseTagError`.
 */
export interface ReleaseTagErrorDetails {
  /**
   * Why the input is invalid.
   */
  reason: ReleaseTagErrorReason;

  /**
   * The tag, if a tag was parsed.
   */
  tag?: string;

  /**
   * The part that is invalid or missing.
   */
  part?: TagPlaceholder;

  /**
   * The invalid value.
   */
  value?: string;

  /**
   * The valid ways to split an ambiguous tag.
   */
  candidates?: readonly ReleaseTagCandidate[];
}

/**
 * One way to split a tag into the placeholders of a template: the value of
 * each placeholder in the template.
 */
export type ReleaseTagCandidate = Partial<Record<TagPlaceholder, string>>;
