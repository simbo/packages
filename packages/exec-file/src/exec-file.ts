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
 * Runs an executable and returns its output as UTF-8 text.
 *
 * The arguments are passed as given, without a shell. Executables that
 * interpret arguments as commands, such as Git with `--upload-pack`, can still
 * run them; pass untrusted values only where the executable cannot read them
 * as options.
 *
 * @param file - The executable, as a name on the `PATH` or a path.
 * @param args - The arguments.
 * @param options - Options for running the command.
 * @returns The command line and the unchanged output as text.
 * @throws {ExecFileError} if the command cannot be started, exits with a non-zero code, is terminated, or exceeds `maxBuffer`.
 */
export async function execFile(
  file: string,
  args: readonly string[],
  options: ExecFileOptions = {},
): Promise<ExecFileResult<string>> {
  const { command, stdout, stderr } = await run(file, args, options, true);
  return { command, stdout: stdout.toString('utf8'), stderr: stderr.toString('utf8') };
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
  return run(file, args, options, false);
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
 * Runs an executable with buffered output.
 *
 * @param file - The executable.
 * @param args - The arguments.
 * @param options - Options for running the command.
 * @param text - Whether the caller expects text, which adds the standard output to error messages.
 * @returns The command line and the output as buffers.
 * @throws {ExecFileError} if the command fails.
 */
async function run(
  file: string,
  args: readonly string[],
  options: ExecFileOptions,
  text: boolean,
): Promise<ExecFileResult<Buffer>> {
  const { cwd = processCwd(), env, maxBuffer = DEFAULT_MAX_BUFFER, timeout, signal, debug } = options;
  const command = formatCommand(file, args);

  debug?.(`Running ${command} in ${cwd}`);

  try {
    const { stdout, stderr } = await execFileAsync(file, args, {
      cwd,
      env: env ? { ...processEnv, ...env } : processEnv,
      encoding: 'buffer',
      maxBuffer,
      timeout,
      signal,
    });
    return { command, stdout, stderr };
  } catch (error) {
    throw toExecFileError({ file, args, command, timeout, text }, error);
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
 * @param call.text - Whether the standard output is text.
 * @param error - The error of `execFile`.
 * @returns The error for the failed command.
 */
function toExecFileError(
  call: { file: string; args: readonly string[]; command: string; timeout: number | undefined; text: boolean },
  error: unknown,
): ExecFileError {
  const { file, args, command, timeout, text } = call;
  const { code, killed, signal, stdout, stderr } = (error ?? {}) as {
    code?: unknown;
    killed?: unknown;
    signal?: unknown;
    stdout?: unknown;
    stderr?: unknown;
  };

  const stdoutBuffer = Buffer.isBuffer(stdout) ? stdout : Buffer.alloc(0);
  const stdoutValue = text ? stdoutBuffer.toString('utf8') : stdoutBuffer;
  const stderrText = Buffer.isBuffer(stderr) ? stderr.toString('utf8') : '';
  const reason = failureReason({ code, killed, signal, timeout }, error);
  const output = shortenOutput([stderrText, typeof stdoutValue === 'string' ? stdoutValue : '']);

  return new ExecFileError(`${command} failed (${reason})${output ? `\n${output}` : ''}`, {
    file,
    args,
    command,
    exitCode: typeof code === 'number' ? code : undefined,
    signal: typeof signal === 'string' ? signal : undefined,
    stdout: stdoutValue,
    stderr: stderrText,
    cause: error,
  });
}

/**
 * Describes why a command failed: its exit code, the signal or timeout that
 * terminated it, or the error that prevented it from running.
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
  if (typeof code === 'number') return `exit code ${code}`;
  if (typeof code !== 'string' && typeof signal === 'string') {
    return killed === true && timeout ? `timed out after ${timeout} ms` : `terminated by ${signal}`;
  }
  return error instanceof Error ? error.message : String(error);
}

/**
 * Joins the non-empty, trimmed outputs and shortens them for messages.
 *
 * @param outputs - The outputs as text.
 * @returns The shortened output, or an empty string if there is none.
 */
function shortenOutput(outputs: readonly string[]): string {
  const output = outputs
    .map(part => part.trim())
    .filter(part => part.length > 0)
    .join('\n');
  return output.length > MAX_OUTPUT_LENGTH ? `${output.slice(0, MAX_OUTPUT_LENGTH)}…` : output;
}
