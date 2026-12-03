/**
 * The identity of a GitHub repository.
 */
export interface GitHubRepository {
  /**
   * The host, such as `github.com` or the host of a GitHub Enterprise Server.
   */
  host: string;

  /**
   * The user or organization that owns the repository.
   */
  owner: string;

  /**
   * The name of the repository.
   */
  name: string;
}

/**
 * The options of `parseRepository()`.
 */
export interface ParseRepositoryOptions {
  /**
   * The host if the value has none.
   *
   * @default 'github.com'
   */
  defaultHost?: string;
}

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
 * The options of `formatRepository()`.
 */
export interface FormatRepositoryOptions {
  /**
   * Whether to start with the host, as in `github.com/owner/name`.
   *
   * @default true
   */
  includeHost?: boolean;
}

/**
 * Why a repository cannot be determined.
 *
 * - `invalid-repository`: a value is not in the format `[HOST/]OWNER/NAME`
 * - `missing-remote`: the Git remote cannot be read, for example because it does not exist
 * - `invalid-remote-url`: the URL of the Git remote is no repository URL
 * - `missing-environment`: `GITHUB_REPOSITORY` is not set
 * - `invalid-environment`: `GITHUB_REPOSITORY` or `GITHUB_SERVER_URL` is invalid
 */
export type GitHubRepositoryErrorReason =
  'invalid-repository' | 'missing-remote' | 'invalid-remote-url' | 'missing-environment' | 'invalid-environment';
