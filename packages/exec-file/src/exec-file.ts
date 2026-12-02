import { constants } from 'node:buffer';
import { execFile as nodeExecFile } from 'node:child_process';
import { cwd as processCwd, env as processEnv } from 'node:process';
import { promisify } from 'node:util';

import { ExecFileError } from './exec-file-error.js';
import type { ExecFileOptions, ExecFileResult } from './exec-file.types.js';

const execFileAsync = promisify(nodeExecFile);

/**
 * The default for `maxBuffer`: 256 MiB, below the maximum string length of V8.
 */
const DEFAULT_MAX_BUFFER = 268_435_456;

/**
 * The maximum length of the output in error messages.
 */
const MAX_OUTPUT_LENGTH = 500;

/**
 * The largest number of bytes of a character in UTF-8.
 */
const MAX_UTF8_CHARACTER_BYTES = 4;

/**
 * The bytes of each output decoded for error messages: enough for
 * `MAX_OUTPUT_LENGTH` characters.
 */
const MAX_OUTPUT_BYTES = MAX_OUTPUT_LENGTH * MAX_UTF8_CHARACTER_BYTES;

/**
 * Runs an executable and returns its output as UTF-8 text.
 *
 * The arguments are passed as given, without a shell. Executables that
 * interpret arguments as commands, such as Git with `--upload-pack`, can still
 * run them; pass untrusted values only where the executable cannot read them
 * as options. Standard input is closed, so a command that reads it gets the
 * end of input instead of waiting.
 *
 * @param file - The executable, as a name on the `PATH` or a path.
 * @param args - The arguments.
 * @param options - Options for running the command.
 * @returns The command line and the unchanged output as text.
 * @throws {RangeError} if `maxBuffer` exceeds the maximum string length of V8.
 * @throws {ExecFileError} if the command cannot be started, exits with a non-zero code, is terminated, or exceeds `maxBuffer`.
 */
export async function execFile(
  file: string,
  args: readonly string[],
  options: ExecFileOptions = {},
): Promise<ExecFileResult<string>> {
  const { maxBuffer = DEFAULT_MAX_BUFFER } = options;
  if (maxBuffer > constants.MAX_STRING_LENGTH) {
    throw new RangeError(
      `maxBuffer must not exceed ${constants.MAX_STRING_LENGTH} for text output; use execFileBuffer() for larger output.`,
    );
  }
  return run(file, args, options, output => output.toString('utf8'));
}

/**
 * Runs an executable and returns its raw output, for binary data.
 *
 * The arguments are passed as given, without a shell, as for `execFile()`.
 *
 * @param file - The executable, as a name on the `PATH` or a path.
 * @param args - The arguments.
 * @param options - Options for running the command.
 * @returns The command line and the unchanged output as buffers.
 * @throws {ExecFileError} if the command cannot be started, exits with a non-zero code, is terminated, or exceeds `maxBuffer`.
 */
export async function execFileBuffer(
  file: string,
  args: readonly string[],
  options: ExecFileOptions = {},
): Promise<ExecFileResult<Buffer>> {
  return run(file, args, options, output => output);
}

/**
 * Formats a command for messages, quoting the parts that contain special characters.
 *
 * @param file - The executable.
 * @param args - The arguments.
 * @returns The command line.
 */
export function formatCommand(file: string, args: readonly string[]): string {
  return [file, ...args].map(part => (/^[\w%+,./:=@^~-]+$/.test(part) ? part : JSON.stringify(part))).join(' ');
}

/**
 * Runs an executable with buffered output and converts the output.
 *
 * @param file - The executable.
 * @param args - The arguments.
 * @param options - Options for running the command.
 * @param convert - Converts an output buffer into the result type.
 * @returns The command line and the converted output.
 * @throws {ExecFileError} if the command fails.
 */
async function run<T extends Buffer | string>(
  file: string,
  args: readonly string[],
  options: ExecFileOptions,
  convert: (output: Buffer) => T,
): Promise<ExecFileResult<T>> {
  const { cwd = processCwd(), env, maxBuffer = DEFAULT_MAX_BUFFER, timeout, signal, debug } = options;
  const command = formatCommand(file, args);

  debug?.(`Running ${command} in ${cwd}`);

  try {
    const pending = execFileAsync(file, args, {
      cwd,
      env: env ? { ...processEnv, ...env } : processEnv,
      encoding: 'buffer',
      maxBuffer,
      timeout,
      signal,
    });
    // `execFile` keeps standard input open; close it so that a command that reads it does not wait forever.
    pending.child.stdin?.end();
    const { stdout, stderr } = await pending;
    return { command, stdout: convert(stdout), stderr: convert(stderr) };
  } catch (error) {
    throw toExecFileError({ file, args, command, timeout, convert }, error);
  }
}

/**
 * Converts an error of `execFile` from `node:child_process` into an `ExecFileError`.
 *
 * @param call - The command and how it was run.
 * @param call.file - The executable.
 * @param call.args - The arguments.
 * @param call.command - The command line.
 * @param call.timeout - The timeout of the command.
 * @param call.convert - Converts an output buffer into the result type.
 * @param error - The error of `execFile`.
 * @returns The error for the failed command.
 */
function toExecFileError<T extends Buffer | string>(
  call: {
    file: string;
    args: readonly string[];
    command: string;
    timeout: number | undefined;
    convert: (output: Buffer) => T;
  },
  error: unknown,
): ExecFileError<T> {
  const { file, args, command, timeout, convert } = call;
  const { code, killed, signal, stdout, stderr } = (error ?? {}) as {
    code?: unknown;
    killed?: unknown;
    signal?: unknown;
    stdout?: unknown;
    stderr?: unknown;
  };

  const stdoutBuffer = Buffer.isBuffer(stdout) ? stdout : Buffer.alloc(0);
  const stderrBuffer = Buffer.isBuffer(stderr) ? stderr : Buffer.alloc(0);
  const stdoutValue = convert(stdoutBuffer);
  const reason = failureReason({ code, killed, signal, timeout }, error);
  // Binary standard output stays out of the message.
  const output = shortenOutput(typeof stdoutValue === 'string' ? [stderrBuffer, stdoutBuffer] : [stderrBuffer]);

  return new ExecFileError(`${command} failed (${reason})${output ? `\n${output}` : ''}`, {
    file,
    args,
    command,
    // A command that Node.js terminated, such as on timeout, did not exit on its own, even if it exited with a code.
    exitCode: typeof code === 'number' && killed !== true ? code : undefined,
    signal: typeof signal === 'string' ? signal : undefined,
    stdout: stdoutValue,
    stderr: convert(stderrBuffer),
    cause: error,
  });
}

/**
 * Describes why a command failed: the timeout that terminated it, its exit
 * code, the signal that terminated it, or the error that prevented it from
 * running.
 *
 * @param failure - The properties of the error of `execFile`.
 * @param failure.code - The exit code, or an error code such as `ENOENT`.
 * @param failure.killed - Whether Node.js terminated the command.
 * @param failure.signal - The signal that terminated the command.
 * @param failure.timeout - The timeout of the command.
 * @param error - The error of `execFile`.
 * @returns The reason for messages.
 */
function failureReason(
  failure: { code: unknown; killed: unknown; signal: unknown; timeout: number | undefined },
  error: unknown,
): string {
  const { code, killed, signal, timeout } = failure;
  if (killed === true && timeout && typeof code !== 'string') return `timed out after ${timeout} ms`;
  if (typeof code === 'number') return `exit code ${code}`;
  if (typeof code !== 'string' && typeof signal === 'string') return `terminated by ${signal}`;
  return error instanceof Error ? error.message : String(error);
}

/**
 * Decodes the start of each output, joins the non-empty ones, and shortens
 * them for messages, without decoding the full output.
 *
 * @param outputs - The output buffers.
 * @returns The shortened output, or an empty string if there is none.
 */
function shortenOutput(outputs: readonly Buffer[]): string {
  const output = outputs
    .map(part => part.subarray(0, MAX_OUTPUT_BYTES).toString('utf8').trim())
    .filter(part => part.length > 0)
    .join('\n');
  return output.length > MAX_OUTPUT_LENGTH ? `${output.slice(0, MAX_OUTPUT_LENGTH)}…` : output;
}
