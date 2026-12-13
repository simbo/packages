import type { GitOptions } from '@simbo/git-exec';

/**
 * Options for the environment of the Git commands of a query.
 */
export interface GitEnvironmentOptions {
  /**
   * Environment variables for the Git commands, merged over `process.env`. A
   * variable set to `undefined` is removed, such as `GIT_DIR` that Git sets
   * for hooks.
   */
  env?: GitOptions['env'];
}

/**
 * Options for a query on a Git repository.
 */
export interface GitRepositoryOptions extends GitEnvironmentOptions {
  /**
   * A directory inside the Git repository.
   *
   * @default process.cwd()
   */
  cwd?: string;
}

/**
 * The options of `getRemoteUrl()`.
 */
export interface RemoteUrlOptions extends GitRepositoryOptions {
  /**
   * The name of the remote.
   *
   * @default 'origin'
   */
  remote?: string;
}

/**
 * The options of `findMergeBase()`.
 */
export interface MergeBaseOptions extends GitRepositoryOptions {
  /**
   * The ref to find the merge base with.
   *
   * @default 'HEAD'
   */
  head?: string;
}

/**
 * The options of `listRemoteBranches()`.
 */
export interface RemoteBranchesOptions extends GitRepositoryOptions {
  /**
   * The name of the remote whose branches to list.
   *
   * @default all remotes
   */
  remote?: string;
}

/**
 * A remote-tracking branch, such as `refs/remotes/origin/main`.
 */
export interface RemoteBranch {
  /**
   * The name of the remote, such as `origin`.
   */
  remote: string;

  /**
   * The name of the branch on the remote, such as `main` or `feature/login`.
   */
  name: string;

  /**
   * The full ref, such as `refs/remotes/origin/main`.
   */
  ref: string;
}

/**
 * Selects commits by the revisions they are reachable from.
 */
export interface CommitSelection {
  /**
   * The revisions whose history to select, such as branches, tags or SHAs; at
   * least one.
   */
  include: string[];

  /**
   * The revisions whose history to leave out.
   *
   * @default []
   */
  exclude?: string[];

  /**
   * Leaves out the commits on remote-tracking branches: `true` for all of them,
   * or `{ except }` for all but the branches with these names on any remote,
   * such as `main` for `origin/main` and `upstream/main`. The symbolic
   * `<remote>/HEAD` never counts as a branch, so it does not keep an excepted
   * branch out.
   *
   * @default false
   */
  excludeRemoteBranches?: boolean | { except: string[] };
}

/**
 * The options of `countCommits()`.
 */
export type CountCommitsOptions = CommitSelection & GitRepositoryOptions;

/**
 * Limits a query to paths in the directory of the repository.
 */
export interface PathOptions {
  /**
   * The paths to limit the query to, relative to `cwd` and with `/` as
   * separator, such as `src/index.ts` or `.changeset`. They are matched
   * literally, without wildcards, also when `GIT_GLOB_PATHSPECS` or
   * `GIT_ICASE_PATHSPECS` are set; a directory matches everything below it.
   *
   * @default the whole directory `cwd`
   */
  paths?: string[];
}

/**
 * The options of `listDeletedPaths()` and `listDeletedFiles()`.
 */
export type DeletedPathsOptions = CommitSelection & PathOptions & GitRepositoryOptions;

/**
 * A version of a file that a commit deleted.
 */
export interface DeletedFile {
  /**
   * The path of the file, relative to `cwd` with `/` as separator.
   */
  path: string;

  /**
   * The object name of the blob that the file had before the deletion, as
   * `hashFiles()` returns it for the same contents.
   */
  object: string;
}

/**
 * The options of `listTreeFiles()`.
 */
export type TreeFilesOptions = PathOptions & GitRepositoryOptions;

/**
 * The options of `listChangedPaths()`.
 */
export interface ChangedPathsOptions extends PathOptions, GitRepositoryOptions {
  /**
   * Leaves out the paths that exist at the commit but not in the working
   * tree, whether a later commit, the index or the working tree deleted them,
   * so that only added and modified paths remain, like
   * `git diff --diff-filter=d`. The old path of a rename counts as deleted.
   *
   * @default false
   */
  excludeDeleted?: boolean;
}

/**
 * The options of `hashFiles()`.
 */
export interface HashFilesOptions extends GitRepositoryOptions {
  /**
   * A ref, such as a branch, a tag or a SHA, to read the files at instead of
   * the working tree.
   *
   * @default the working tree
   */
  ref?: string;
}

/**
 * Why a query on a Git repository failed.
 *
 * - `no-repository`: the directory is missing or Git cannot open a repository
 *   from it, for example because the directory is outside a repository
 * - `unknown-ref`: the ref does not exist or does not point to a commit
 * - `no-merge-base`: two commits have no history in common
 * - `missing-history`: the clone is shallow and lacks a ref or the merge base,
 *   which may be in the history that was not fetched; Git cannot tell this
 *   apart from a ref that does not exist
 * - `missing-remote`: the remote does not exist
 */
export type GitRepositoryErrorReason =
  'no-repository' | 'unknown-ref' | 'no-merge-base' | 'missing-history' | 'missing-remote';
