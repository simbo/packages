import { getEventRange } from '@simbo/github-actions-utils';

import type { EventCommits, EventCommitsOptions } from './github-event-commits.types.js';
import { resolveEventCommits } from './resolve-event-commits.js';

/**
 * Gets the commits a workflow event introduces, from its name and payload.
 *
 * Reads the range with `getEventRange()` of `@simbo/github-actions-utils` and
 * resolves it with `resolveEventCommits()`.
 *
 * @param name - The name of the event, such as `GITHUB_EVENT_NAME`.
 * @param payload - The event payload, such as `readEventPayload()` returns it.
 * @param options - The directory of the repository.
 * @returns A promise that resolves to the commits, or to `undefined` for
 * events without a range, such as `workflow_dispatch` or the push of a deleted
 * ref.
 * @throws {EventCommitsError} if a commit of the event is missing; see
 * `resolveEventCommits()`.
 * @throws {GitRepositoryError} With the reason `no-repository` if the directory
 * is missing or Git cannot open a repository from it.
 * @throws {GitError} if Git fails otherwise, cannot be started or is terminated.
 */
export async function getEventCommits(
  name: string,
  payload: unknown,
  options: EventCommitsOptions = {},
): Promise<EventCommits | undefined> {
  const range = getEventRange(name, payload);
  return range === undefined ? undefined : resolveEventCommits(range, options);
}
