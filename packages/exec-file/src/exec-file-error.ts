import type { ExecFileErrorDetails } from './exec-file.types.js';

/**
 * An error thrown when a command fails, with the output as text for
 * `execFile()` or as buffer for `execFileBuffer()`.
 */
export class ExecFileError<T extends Buffer | string = Buffer | string> extends Error {
  /**
   * The executable.
   */
  public readonly file: string;

  /**
   * The arguments.
   */
  public readonly args: readonly string[];

  /**
   * The command line, for messages.
   */
  public readonly command: string;

  /**
   * The exit code, or `undefined` if the command did not exit on its own.
   */
  public readonly exitCode: number | undefined;

  /**
   * The name of the signal that terminated the command, such as `SIGTERM`, or
   * `undefined`.
   */
  public readonly signal: string | undefined;

  /**
   * The standard output up to the failure, unchanged.
   */
  public readonly stdout: T;

  /**
   * The standard error output up to the failure, unchanged.
   */
  public readonly stderr: T;

  /**
   * Creates an error for a failed command.
   *
   * @param message - The error message.
   * @param details - The details of the failed command.
   */
  public constructor(message: string, details: ExecFileErrorDetails<T>) {
    super(message, { cause: details.cause });
    this.name = 'ExecFileError';
    this.file = details.file;
    this.args = details.args;
    this.command = details.command;
    this.exitCode = details.exitCode;
    this.signal = details.signal;
    this.stdout = details.stdout;
    this.stderr = details.stderr;
  }
}
