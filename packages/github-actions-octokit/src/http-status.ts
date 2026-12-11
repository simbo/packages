/**
 * HTTP statuses that the GitHub API uses for expected failures, to compare
 * with `hasStatus()`.
 */
export const HTTP_STATUS = {
  /**
   * The resource does not exist, or the token may not see it.
   */
  NOT_FOUND: 404,

  /**
   * The request is valid but cannot be processed, for example because a
   * reference already exists or a ruleset forbids it.
   */
  UNPROCESSABLE_ENTITY: 422,
} as const;
