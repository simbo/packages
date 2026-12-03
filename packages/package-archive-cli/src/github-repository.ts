import { git } from '@simbo/git-exec';
import { UserFacingError } from '@simbo/user-facing-error';

import type { GitHubRepository } from './package-archive-cli.types.js';

const DEFAULT_HOST = 'github.com';

/**
 * `[HOST/]OWNER/NAME`, as the GitHub CLI accepts it.
 */
const REPOSITORY_OPTION = /^(?:(?<host>[\w.-]+)\/)?(?<owner>[\w.-]+)\/(?<name>[\w.-]+)$/u;

/**
 * An SCP-like Git URL, such as `git@github.com:owner/name.git`.
 */
const SCP_URL = /^(?:[^@/]+@)?(?<host>[^:/]+):(?<path>[^/].*)$/u;

/**
 * The path of a repository URL: `OWNER/NAME`, optionally with slashes around
 * it and `.git`.
 */
const REPOSITORY_PATH = /^\/*(?<owner>[\w.-]+)\/(?<name>[\w.-]+?)(?:\.git)?\/*$/u;

/**
 * Parses a repository option `[HOST/]OWNER/NAME`, like the GitHub CLI.
 *
 * @param value - The option value.
 * @returns The repository.
 * @throws {UserFacingError} If the value has another format.
 */
export function parseRepositoryOption(value: string): GitHubRepository {
  const { host = DEFAULT_HOST, owner, name } = groups(REPOSITORY_OPTION, value);
  if (owner === undefined || name === undefined) {
    throw new UserFacingError(
      `Invalid repository "${value}" (expected [HOST/]OWNER/NAME, such as "owner/name").`,
      true,
    );
  }
  return { host, owner, name };
}

/**
 * Parses the URL of a Git remote on a GitHub host, in HTTPS, SSH or SCP-like
 * syntax.
 *
 * @param url - The remote URL, such as `git@github.com:owner/name.git`.
 * @returns The repository, or `undefined` if the URL has another format.
 */
export function parseRemoteUrl(url: string): GitHubRepository | undefined {
  const scp = url.includes('://') ? {} : groups(SCP_URL, url);
  const location = scp.host === undefined ? URL.parse(url) : { hostname: scp.host, pathname: scp.path ?? '' };
  if (location === null || location.hostname === '') return undefined;
  const { owner, name } = groups(REPOSITORY_PATH, location.pathname);
  return owner === undefined || name === undefined ? undefined : { host: location.hostname, owner, name };
}

/**
 * Matches a regular expression and returns its named groups.
 *
 * @param pattern - The regular expression.
 * @param text - The text.
 * @returns The named groups; missing groups are `undefined`.
 */
function groups(pattern: RegExp, text: string): Record<string, string | undefined> {
  return pattern.exec(text)?.groups ?? {};
}

/**
 * Determines the GitHub repository of the `origin` remote.
 *
 * @param workingDir - A directory in the Git repository.
 * @returns The repository.
 * @throws {UserFacingError} If there is no `origin` remote or its URL is no GitHub repository URL.
 */
export async function getOriginRepository(workingDir: string): Promise<GitHubRepository> {
  let url: string;
  try {
    url = await git(['remote', 'get-url', 'origin'], { cwd: workingDir });
  } catch (error) {
    throw UserFacingError.from(error, 'Cannot determine the repository from the "origin" remote', {
      hint: 'Pass the repository with --repo OWNER/NAME.',
    });
  }
  const repository = parseRemoteUrl(url);
  if (repository === undefined) {
    throw new UserFacingError(`The "origin" remote "${url}" is no GitHub repository URL.`, {
      hint: 'Pass the repository with --repo OWNER/NAME.',
    });
  }
  return repository;
}
