/**
 * A GitHub repository, split into owner and name.
 */
export interface Repository {
  /**
   * The user or organization that owns the repository.
   */
  owner: string;

  /**
   * The name of the repository.
   */
  repo: string;
}

/**
 * The main function of a GitHub Action.
 */
export type ActionMain = () => Promise<void> | void;

/**
 * The event payload of a workflow run, parsed from the file at
 * `GITHUB_EVENT_PATH`.
 */
export type EventPayload = Record<string, unknown>;

/**
 * A segment of a path into an event payload: a key of an object or an index of
 * an array.
 */
export type EventPathSegment = number | string;

/**
 * A workflow event whose payload names a range of commits.
 */
export type RangeEventName = 'merge_group' | 'pull_request' | 'pull_request_target' | 'push';

/**
 * The range of commits a workflow event introduces, as sent in its payload.
 */
export interface EventRange {
  /**
   * The name of the event.
   */
  event: RangeEventName;

  /**
   * The full SHA of the commit before the range: the base of a pull request or
   * a merge group, or the previous commit of a pushed ref.
   *
   * `undefined` if the event has no previous commit, such as the push of a new
   * branch or tag.
   */
  base: string | undefined;

  /**
   * The full SHA of the last commit of the range.
   */
  head: string;

  /**
   * The pushed ref, such as `refs/heads/main` or `refs/tags/v1.0.0`.
   *
   * `undefined` for other events than `push`, or if the payload has no ref.
   */
  ref: string | undefined;
}
