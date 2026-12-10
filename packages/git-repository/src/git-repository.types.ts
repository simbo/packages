/**
 * Options for a query on a Git repository.
 */
export interface GitRepositoryOptions {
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
