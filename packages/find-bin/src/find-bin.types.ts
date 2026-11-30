/**
 * Options for finding a binary executable.
 */
export interface Options {
  /**
   * The working directory to start searching for the binary in.
   * If not specified, the current working directory will be used.
   *
   * @default process.cwd()
   */
  workingDir?: string;
}
