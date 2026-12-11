import { isCommitSha, isZeroSha } from './commit-sha.js';
import type { EventRange } from './github-actions-utils.types.js';
import { readEventString } from './read-event-value.js';

/**
 * Reads the range of an event payload as sent.
 *
 * @param name - The name of the event.
 * @param payload - The event payload.
 * @returns The range as sent, with an empty string for a missing SHA, or
 * `undefined` for events without a range.
 */
function readRange(name: string, payload: unknown): (Omit<EventRange, 'base'> & { base: string }) | undefined {
  switch (name) {
    case 'pull_request':
    case 'pull_request_target': {
      return {
        event: name,
        base: readEventString(payload, 'pull_request', 'base', 'sha'),
        head: readEventString(payload, 'pull_request', 'head', 'sha'),
        ref: undefined,
      };
    }
    case 'merge_group': {
      return {
        event: name,
        base: readEventString(payload, 'merge_group', 'base_sha'),
        head: readEventString(payload, 'merge_group', 'head_sha'),
        ref: undefined,
      };
    }
    case 'push': {
      const ref = readEventString(payload, 'ref');
      return {
        event: name,
        base: readEventString(payload, 'before'),
        head: readEventString(payload, 'after'),
        ref: ref === '' ? undefined : ref,
      };
    }
    default: {
      return undefined;
    }
  }
}

/**
 * Gets the range of commits a workflow event introduces, from its payload.
 *
 * - `pull_request` and `pull_request_target`: from the base to the head of the
 *   pull request (not the merge commit);
 * - `merge_group`: from the base to the head of the merge group;
 * - `push`: from the previous to the new commit of the pushed ref.
 *
 * The SHAs are not checked against a repository.
 *
 * @param name - The name of the event, such as `GITHUB_EVENT_NAME`.
 * @param payload - The event payload.
 * @returns The range, with `base` `undefined` for a new branch or tag; or
 * `undefined` for other events, for a deleted ref, and for a payload without
 * valid commit SHAs.
 */
export function getEventRange(name: string, payload: unknown): EventRange | undefined {
  const range = readRange(name, payload);
  if (range === undefined || !isCommitSha(range.base) || !isCommitSha(range.head) || isZeroSha(range.head)) {
    return undefined;
  }
  return { ...range, base: isZeroSha(range.base) ? undefined : range.base };
}
