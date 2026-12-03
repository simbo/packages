import type { GitHubRepository } from './github-repository.types.js';
import { isDotName } from './repository-name.js';

/**
 * An SCP-like Git URL, such as `git@github.com:owner/name.git` or
 * `git@github.com:/owner/name.git`. The host has at least two characters, so
 * that Windows paths such as `C:/owner/name` are no SCP-like URLs.
 */
const SCP_URL = /^(?:[^@/]+@)?(?<host>[^:/]{2,}):(?<path>.+)$/u;

/**
 * Protocols whose port belongs to the host of the web interface.
 */
const WEB_PROTOCOLS: ReadonlySet<string> = new Set(['http:', 'https:']);

/**
 * The path of a repository URL: `OWNER/NAME`, optionally with slashes around
 * it and `.git`.
 */
const REPOSITORY_PATH = /^\/*(?<owner>[\w.-]+)\/(?<name>[\w.-]+?)(?:\.git)?\/*$/u;

/**
 * Parses the URL of a Git remote on a GitHub host, in HTTPS, SSH or SCP-like
 * syntax, such as `https://github.com/owner/name.git`,
 * `ssh://git@github.com/owner/name.git` or `git@github.com:owner/name.git`.
 *
 * The host is taken from the URL without user and lowercased. HTTP(S) URLs
 * keep their port, such as `ghe.example.com:8443`; SSH ports are dropped,
 * because they do not belong to the web host. The path must be `OWNER/NAME`,
 * optionally with `.git`. Local paths and `file:` URLs are no repository URLs.
 *
 * @param url - The remote URL.
 * @returns The repository, or `undefined` if the URL has another format.
 */
export function parseRemoteUrl(url: string): GitHubRepository | undefined {
  const value = url.trim();
  const scp = value.includes('://') ? {} : groups(SCP_URL, value);
  const location =
    scp.host === undefined
      ? URL.parse(value)
      : { protocol: 'ssh:', host: scp.host, hostname: scp.host, pathname: scp.path ?? '' };
  if (location === null || location.hostname === '') return undefined;
  const { owner, name } = groups(REPOSITORY_PATH, location.pathname);
  const host = WEB_PROTOCOLS.has(location.protocol) ? location.host : location.hostname;
  return owner === undefined || name === undefined || isDotName(name)
    ? undefined
    : { host: host.toLowerCase(), owner, name };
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
