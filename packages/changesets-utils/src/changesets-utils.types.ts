/**
 * Options for every function of this package.
 */
export interface ChangesetsOptions {
  /**
   * A directory inside the repository. The root with `.changeset/` is found
   * from there, as the Changesets CLI does.
   *
   * @default process.cwd()
   */
  cwd?: string;
}

/**
 * Options with an optional Git ref to compare against.
 */
export interface ChangesetsSinceOptions extends ChangesetsOptions {
  /**
   * A Git ref, such as `origin/main`. Only changesets added or changed since
   * the merge base of `HEAD` and this ref count, as with `changeset status
   * --since`. With `ref`, the merge base of `ref` and this ref.
   */
  since?: string;

  /**
   * A Git ref, such as `HEAD~1` or `origin/main`. The changesets, the
   * configuration, the pre mode state, and the packages are read as they are
   * at this commit instead of from the working tree, from a temporary detached
   * Git worktree that is always removed again. Paths of the result stay
   * relative to the root of `cwd`.
   */
  ref?: string;
}

/**
 * Options with a required Git ref to compare against.
 */
export interface ChangesetsBaseOptions extends ChangesetsOptions {
  /**
   * A Git ref, such as `origin/main`. Changes are compared between the merge
   * base of `HEAD` and this ref and the working tree.
   */
  base: string;
}

/**
 * Options to find changesets that were consumed already.
 */
export interface FindConsumedChangesetsOptions extends ChangesetsOptions {
  /**
   * The changeset files to check, relative to the root with `.changeset/`,
   * such as `.changeset/brave-cats-dance.md`.
   */
  files: string[];

  /**
   * The Git refs whose history counts, such as `origin/main`.
   */
  refs: string[];

  /**
   * A Git ref, such as `HEAD~1` or `refs/pull/1/head`, whose files to compare
   * with the deleted versions instead of the files in the working tree, as
   * with the `ref` of `getChangesetStatus()`. With `match: 'path'`, it is only
   * checked to exist.
   *
   * @default the working tree
   */
  ref?: string;

  /**
   * How a deleted file matches a file of `files`: by its contents or by its
   * path alone.
   *
   * @default 'contents'
   */
  match?: ConsumedChangesetMatch;
}

/**
 * How `findConsumedChangesets()` matches a deleted file with a changeset.
 *
 * - `contents`: a deleted version of the file has the same contents, so a new
 *   changeset that reuses the name of a consumed one does not count, but a
 *   consumed changeset whose text changed does not count either
 * - `path`: a file with the same path was deleted, whatever its contents, so
 *   every reuse of the name of a consumed changeset counts
 */
export type ConsumedChangesetMatch = 'contents' | 'path';

/**
 * Options of a `MissingHistoryError`.
 */
export interface MissingHistoryErrorOptions extends ErrorOptions {
  /**
   * What is missing: the merge base of `HEAD` and the ref, or the commit of
   * the ref itself.
   *
   * @default 'merge-base'
   */
  missing?: 'merge-base' | 'commit';
}

/**
 * A version type that a changeset can request for a package.
 */
export type ChangesetVersionType = 'major' | 'minor' | 'patch' | 'none';

/**
 * A version type that releases a package.
 */
export type ReleaseVersionType = Exclude<ChangesetVersionType, 'none'>;

/**
 * A parsed changeset file.
 */
export interface ChangesetFile {
  /**
   * The Changesets ID, the file name without `.md`, such as `brave-cats-dance`
   * or `pre/brave-cats-dance`.
   */
  id: string;

  /**
   * The path relative to the root, such as `.changeset/brave-cats-dance.md`.
   */
  file: string;

  /**
   * The summary below the front matter.
   */
  summary: string;

  /**
   * The packages and version types of the front matter.
   */
  releases: { name: string; type: ChangesetVersionType }[];
}

/**
 * A problem that keeps Changesets from versioning.
 */
export interface ChangesetProblem {
  /**
   * The file with the problem, relative to the root with `.changeset/`, such as
   * `.changeset/brave-cats-dance.md` or `.changeset/config.json`. It is
   * missing when the problem belongs to no single file.
   */
  file?: string;

  /**
   * The message of Changesets.
   */
  message: string;
}

/**
 * A package that applying the changesets would release.
 */
export interface PackageRelease {
  /**
   * The package name.
   */
  name: string;

  /**
   * The package directory relative to `rootDir`, with `/` as separator; `.`
   * for the root package of a single package repository.
   */
  dir: string;

  /**
   * The version type of the release.
   */
  type: ReleaseVersionType;

  /**
   * The current version.
   */
  oldVersion: string;

  /**
   * The version after the release.
   */
  newVersion: string;

  /**
   * Whether the package is private.
   */
  private: boolean;

  /**
   * The changeset files that release the package, relative to `rootDir`. Empty
   * when only a dependency or a fixed or linked group bumps it.
   */
  changesets: string[];
}

/**
 * What applying the changesets with `changeset version` would do.
 */
export interface ReleasePlan {
  /**
   * The absolute path of the root with `.changeset/`, as the Changesets CLI
   * finds it from `cwd`. All paths of the result are relative to it.
   */
  rootDir: string;

  /**
   * The packages that would be released, sorted by name.
   */
  releases: PackageRelease[];

  /**
   * The changeset files that `changeset version` would consume, relative to
   * `rootDir` and sorted: deleted, or moved to `.changeset/pre/` in pre mode.
   * Changesets of ignored or skipped private packages stay and are not
   * pending.
   */
  pending: string[];
}

/**
 * The state of the changesets, with all problems collected.
 */
export interface ChangesetStatus extends ReleasePlan {
  /**
   * The changeset files relative to `rootDir`, sorted, including invalid ones.
   * With `since`, only those added or changed since the merge base.
   */
  files: string[];

  /**
   * The part of `files` that is new: with `since`, the files that do not exist
   * at the merge base; without `since`, all of `files`.
   */
  added: string[];

  /**
   * The part of `files` that exists at the merge base and was modified since;
   * empty without `since`.
   */
  changed: string[];

  /**
   * All problems of all changesets, the configuration, and the pre mode state,
   * also of changesets that `since` leaves out, because one broken file breaks
   * the release.
   */
  problems: ChangesetProblem[];

  /**
   * Whether applying the changesets would release at least one package.
   */
  releasing: boolean;

  /**
   * The changeset files that `changeset version` would consume, as `pending`,
   * but of all changesets, also with `since`; without `since`, equal to
   * `pending`. Changesets that Changesets cannot plan, such as invalid files, a
   * changeset for an unknown package, or a mixed changeset, are left out.
   * Without `since`, those are in `problems`; with `since`, `problems` names
   * only the planning errors of the changesets since the merge base.
   */
  allPending: string[];
}

/**
 * A changed package that Changesets would version.
 */
export interface PackageRequiringChangesets {
  /**
   * The package name.
   */
  name: string;

  /**
   * The package directory relative to the root, with `/` as separator; `.`
   * for the root package of a single package repository.
   */
  dir: string;

  /**
   * The changed files of the package that match `changedFilePatterns`,
   * relative to the root and sorted.
   */
  files: string[];
}
