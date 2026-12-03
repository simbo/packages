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
 * Environment variables, such as `process.env`.
 */
export type Environment = Readonly<Record<string, string | undefined>>;
