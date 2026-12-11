/**
 * Why Git does not allow a ref name.
 *
 * - `empty`: the name is empty
 * - `at-sign`: the name is the single character `@`
 * - `forbidden-character`: a control character, space, `~`, `^`, `:`, `?`, `*`, `[` or `\`
 * - `double-dot`: `..`
 * - `at-brace`: `@{`
 * - `leading-slash`: the name starts with `/`
 * - `trailing-slash`: the name ends with `/`
 * - `double-slash`: `//`
 * - `trailing-dot`: the name ends with `.`
 * - `component-leading-dot`: a path component starts with `.`
 * - `component-lock-suffix`: a path component ends with `.lock`
 * - `one-level`: the name has no `/`, and one-level names are not allowed
 * - `leading-dash`: a branch or tag name starts with `-`
 * - `head`: the branch or tag name is `HEAD`
 */
export type RefNameProblemReason =
  | 'empty'
  | 'at-sign'
  | 'forbidden-character'
  | 'double-dot'
  | 'at-brace'
  | 'leading-slash'
  | 'trailing-slash'
  | 'double-slash'
  | 'trailing-dot'
  | 'component-leading-dot'
  | 'component-lock-suffix'
  | 'one-level'
  | 'leading-dash'
  | 'head';

/**
 * A reason why Git does not allow a ref name.
 */
export interface RefNameProblem {
  /**
   * Why Git does not allow the name.
   */
  reason: RefNameProblemReason;

  /**
   * What makes the name invalid, to follow the name in a sentence, such as
   * `contains ".."`.
   */
  message: string;
}

/**
 * The options for checking a ref name that apply to every kind of name.
 */
export interface RefNameBaseOptions {
  /**
   * Whether to accept names without `/`, such as `HEAD`, like
   * `--allow-onelevel`. Ignored for branches and tags.
   *
   * @default false
   */
  allowOneLevel?: boolean;
}

/**
 * The options for checking a ref name that may be a short branch name.
 */
export interface BranchRefNameOptions extends RefNameBaseOptions {
  /**
   * Whether the name is a short branch name, such as `main`, like `--branch`:
   * it is checked as `refs/heads/<name>`, and must neither start with `-` nor
   * be `HEAD`. Unlike `git check-ref-format --branch`, shorthands such as
   * `@{-1}` are not expanded, because that needs a repository, so they are
   * invalid.
   *
   * @default false
   */
  branch?: boolean;

  /**
   * Cannot be combined with `branch`.
   */
  tag?: false;
}

/**
 * The options for checking a ref name that may be a short tag name.
 */
export interface TagRefNameOptions extends RefNameBaseOptions {
  /**
   * Cannot be combined with `tag`.
   */
  branch?: false;

  /**
   * Whether the name is a short tag name, such as `v1.2.3`, like `git tag`
   * checks it: it is checked as `refs/tags/<name>`, and must neither start
   * with `-` nor be `HEAD`. `git check-ref-format` has no such option.
   *
   * @default false
   */
  tag?: boolean;
}

/**
 * The options for checking a ref name, like the options of
 * `git check-ref-format`: `branch` and `tag` cannot be combined.
 */
export type RefNameOptions = BranchRefNameOptions | TagRefNameOptions;

/**
 * The type of a ref, by its prefix.
 *
 * - `branch`: `refs/heads/…`
 * - `tag`: `refs/tags/…`
 * - `remote`: `refs/remotes/…`
 * - `pull`: `refs/pull/…`, the pull request refs of GitHub
 * - `other`: any other ref below `refs/`
 */
export type RefType = 'branch' | 'tag' | 'remote' | 'pull' | 'other';

/**
 * A ref split into its type and the name below its prefix.
 */
export interface ParsedRef {
  /**
   * The full ref, such as `refs/tags/v1.2.3`.
   */
  ref: string;

  /**
   * The type of the ref.
   */
  type: RefType;

  /**
   * The name below the prefix of the type, such as `v1.2.3` for
   * `refs/tags/v1.2.3`, `origin/main` for `refs/remotes/origin/main`,
   * `123/merge` for `refs/pull/123/merge`, or the name below `refs/` for
   * other refs.
   */
  name: string;
}
