import type { getOctokit } from '@actions/github';

/**
 * An authenticated Octokit client with rate limit handling.
 */
export type Octokit = ReturnType<typeof getOctokit>;

/**
 * The options of `getOctokit` from `@actions/github`, such as `baseUrl`,
 * `userAgent`, or `request`.
 */
export type CreateOctokitOptions = NonNullable<Parameters<typeof getOctokit>[1]>;

/**
 * The kind of rate limit that GitHub reports.
 */
export type RateLimitKind = 'primary' | 'secondary';

/**
 * The parts of a request description used in log messages.
 */
export interface RateLimitedRequest {
  /**
   * The HTTP method, such as `GET`.
   */
  method: string;

  /**
   * The URL template of the request, such as `/repos/{owner}/{repo}`.
   */
  url: string;
}
