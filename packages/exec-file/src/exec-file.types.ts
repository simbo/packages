import type { Readable } from 'node:stream';

/**
 * Data for the standard input of a command: text, which is written as UTF-8,
 * bytes, or a readable stream, such as `fileHandle.createReadStream()`.
 */
export type ExecFileInput = string | Uint8Array | Readable;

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
   * The standard input of the command. It is closed after the input, or right
   * away without it, so a command that reads it gets the end of input instead
   * of waiting.
   *
   * A stream is piped to the command and detached when the command finishes,
   * but never destroyed, so a file handle of a stream created with
   * `autoClose: false` stays open. If the command exits before reading all of
   * it, the rest of the stream is left to the caller, paused. Input that the
   * command does not read is no error: only the command's own result counts.
   *
   * The command fails without running if the stream has already failed, ended,
   * or been destroyed. If the stream fails, closes before its end, or emits a
   * chunk that standard input cannot take, the command is terminated with
   * `SIGTERM`, and with `SIGKILL` if it is still running a second later; it
   * fails with the error of the input as `cause`.
   */
  input?: ExecFileInput;

  /**
   * The largest amount of data in bytes allowed on standard output or
   * standard error. The command is terminated and fails if it is exceeded.
   * For text output, it must not exceed the maximum string length of V8
   * (`buffer.constants.MAX_STRING_LENGTH`).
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
   * An `AbortSignal` that terminates the command and makes it fail when
   * aborted. Not to be confused with `ExecFileError.signal`, the name of the
   * signal that terminated a command; both follow `node:child_process`.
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
 * Details of a failed command, with the output as text or buffer.
 */
export interface ExecFileErrorDetails<T extends Buffer | string = Buffer | string> {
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
   * exceeded `maxBuffer` or the timeout.
   */
  exitCode: number | undefined;

  /**
   * The name of the signal that terminated the command, such as `SIGTERM`, or
   * `undefined`.
   */
  signal: string | undefined;

  /**
   * The standard output up to the failure, unchanged.
   */
  stdout: T;

  /**
   * The standard error output up to the failure, unchanged.
   */
  stderr: T;

  /**
   * The original error.
   */
  cause: unknown;
}
