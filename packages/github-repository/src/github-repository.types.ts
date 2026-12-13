/**
 * The options of `getRemoteRepository()`.
 */
export interface RemoteRepositoryOptions {
  /**
   * A directory in the Git repository.
   *
   * @default process.cwd()
   */
  cwd?: string;

  /**
   * The name of the remote.
   *
   * @default 'origin'
   */
  remote?: string;
}

/**
 * Why a repository cannot be determined.
 *
 * - `missing-remote`: the Git remote or the repository does not exist
 * - `invalid-remote-url`: the URL of the Git remote is no repository URL
 * - `missing-environment`: `GITHUB_REPOSITORY` is not set
 * - `invalid-environment`: `GITHUB_REPOSITORY` or `GITHUB_SERVER_URL` is invalid
 */
export type GitHubRepositoryErrorReason =
  'missing-remote' | 'invalid-remote-url' | 'missing-environment' | 'invalid-environment';
