/**
 * Options for running an executable.
 */
export interface ExecFileOptions {
  /**
   * The working directory of the command.
   *
   * @default process.cwd()
   */
  cwd?: string;

  /**
   * Environment variables for the command, merged over `process.env`.
   * A variable set to `undefined` is removed from the environment.
   */
  env?: Record<string, string | undefined>;

  /**
   * The largest amount of data in bytes allowed on standard output or
   * standard error. The command is terminated and fails if it is exceeded.
   *
   * @default 268435456 (256 MiB)
   */
  maxBuffer?: number;

  /**
   * The time in milliseconds after which the command is terminated with
   * `SIGTERM` and fails. `0` or `undefined` means no limit.
   */
  timeout?: number;

  /**
   * A signal that terminates the command and makes it fail when aborted.
   */
  signal?: AbortSignal;

  /**
   * A callback for debug messages, such as `core.debug` in GitHub Actions.
   * It receives the command and the working directory before the command runs.
   */
  debug?: (message: string) => void;
}

/**
 * The result of a command that exited with code 0.
 */
export interface ExecFileResult<T extends Buffer | string> {
  /**
   * The command line, for messages.
   */
  command: string;

  /**
   * The standard output, unchanged.
   */
  stdout: T;

  /**
   * The standard error output, unchanged.
   */
  stderr: T;
}

/**
 * Details of a failed command.
 */
export interface ExecFileErrorDetails {
  /**
   * The executable.
   */
  file: string;

  /**
   * The arguments.
   */
  args: readonly string[];

  /**
   * The command line, for messages.
   */
  command: string;

  /**
   * The exit code, or `undefined` if the command did not exit on its own, for
   * example because it could not be started, was terminated by a signal, or
   * exceeded `maxBuffer`.
   */
  exitCode: number | undefined;

  /**
   * The signal that terminated the command, or `undefined`.
   */
  signal: string | undefined;

  /**
   * The standard output up to the failure: text for `execFile()`, a buffer
   * for `execFileBuffer()`.
   */
  stdout: Buffer | string;

  /**
   * The standard error output up to the failure.
   */
  stderr: string;

  /**
   * The original error.
   */
  cause: unknown;
}
