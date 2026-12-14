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
 * The options of `resolveInRunnerDirectory()` and `assertInRunnerDirectory()`.
 */
export interface RunnerDirectoryOptions {
  /**
   * Whether the workspace and the temporary directory of the runner count
   * themselves, not only the paths inside them. Use it for a directory input
   * that may point to the workspace itself.
   *
   * @default false
   */
  allowRoots?: boolean;
}
