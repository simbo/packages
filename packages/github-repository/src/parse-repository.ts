import { GitHubRepositoryError } from './github-repository-error.js';
import type { GitHubRepository, ParseRepositoryOptions } from './github-repository.types.js';
import { isDotName } from './repository-name.js';

/**
 * The default host.
 */
export const DEFAULT_HOST = 'github.com';

/**
 * `[HOST/]OWNER/NAME`, as the GitHub CLI accepts it with `--repo`.
 */
const REPOSITORY = /^(?:(?<host>[\w.-]+(?::\d+)?)\/)?(?<owner>[\w.-]+)\/(?<name>[\w.-]+)$/u;

/**
 * Parses a repository in the format `[HOST/]OWNER/NAME`, as the GitHub CLI
 * accepts it with `--repo`, or `OWNER/NAME` as in `GITHUB_REPOSITORY`.
 *
 * Owner, name and host consist of letters, digits, `_`, `.` and `-`; the host
 * may have a port, such as `ghe.example.com:8443`, and is lowercased. The name
 * must not be `.` or `..`. Surrounding whitespace is ignored.
 *
 * @param value - The value, such as `owner/name` or `github.example.com/owner/name`.
 * @param options - Options for parsing.
 * @returns The repository; the host is `defaultHost` if the value has none.
 * @throws {GitHubRepositoryError} With the reason `invalid-repository` if the value has another format.
 */
export function parseRepository(value: string, options: ParseRepositoryOptions = {}): GitHubRepository {
  const { defaultHost = DEFAULT_HOST } = options;
  const repository = matchRepository(value.trim(), defaultHost);
  if (repository === undefined) {
    throw new GitHubRepositoryError(
      `Invalid repository "${value}" (expected [HOST/]OWNER/NAME, such as "owner/name").`,
      'invalid-repository',
      value,
    );
  }
  return repository;
}

/**
 * Matches `[HOST/]OWNER/NAME`.
 *
 * @param value - The trimmed value.
 * @param defaultHost - The host if the value has none.
 * @returns The repository, or `undefined` if the value has another format.
 */
function matchRepository(value: string, defaultHost: string): GitHubRepository | undefined {
  const groups: Record<string, string | undefined> = REPOSITORY.exec(value)?.groups ?? {};
  const { host = defaultHost, owner, name } = groups;
  return owner === undefined || name === undefined || isDotName(name)
    ? undefined
    : { host: host.toLowerCase(), owner, name };
}
