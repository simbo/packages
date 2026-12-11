import { hasStatus } from './has-status.js';
import { HTTP_STATUS } from './http-status.js';

/**
 * Resolves a request, treating a missing resource as an expected result.
 *
 * @param request - The pending request, such as `octokit.rest.git.getRef(…)`.
 * @returns The result of the request, or `undefined` if it failed with 404 Not Found.
 * @throws {unknown} the error of the request for every other failure.
 */
export async function ignoreNotFound<T>(request: Promise<T>): Promise<T | undefined> {
  try {
    return await request;
  } catch (error) {
    if (hasStatus(error, HTTP_STATUS.NOT_FOUND)) {
      return undefined;
    }
    throw error;
  }
}
