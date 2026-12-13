/**
 * The main function of a GitHub Action.
 */
export type ActionMain = () => Promise<void> | void;

/**
 * The event payload of a workflow run, parsed from the file at
 * `GITHUB_EVENT_PATH`.
 */
export type EventPayload = Record<string, unknown>;
