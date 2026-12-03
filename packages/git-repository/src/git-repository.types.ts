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
 * Why a query on a Git repository failed.
 *
 * - `no-repository`: the directory is missing or Git cannot open a repository
 *   from it, for example because the directory is outside a repository
 * - `unknown-ref`: the ref does not exist or does not point to a commit
 * - `missing-remote`: the remote does not exist
 */
export type GitRepositoryErrorReason = 'no-repository' | 'unknown-ref' | 'missing-remote';
