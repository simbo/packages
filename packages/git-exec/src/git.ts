import { cwd as processCwd } from 'node:process';

import { execa, ExecaError, type VerboseObject } from 'execa';

import { GitError } from './git-error.js';
import type { GitOptions } from './git-exec.types.js';

/**
 * The default for `maxBuffer`: 1 GiB, enough for large diffs and blobs.
 */
const DEFAULT_MAX_BUFFER = 1_073_741_824;

/**
 * The maximum length of the standard error output in messages.
 */
const MAX_OUTPUT_LENGTH = 500;

/**
 * Runs a Git command and returns its raw standard output, for binary data.
 *
 * The arguments are passed to Git as given, without a shell. Pass untrusted
 * values only after `--end-of-options` or `--`, never as options: some options,
 * such as `--upload-pack`, make Git run commands.
 *
 * @param args - The Git arguments.
 * @param options - Options for running the command.
 * @returns The standard output as buffer.
 * @throws {GitError} if Git cannot be started, exits with a non-zero code, or exceeds `maxBuffer`.
 */
export async function gitBuffer(args: readonly string[], options: GitOptions = {}): Promise<Buffer> {
  const { cwd = processCwd(), env, maxBuffer = DEFAULT_MAX_BUFFER, debug } = options;

  try {
    const { stdout } = await execa('git', args, {
      cwd,
      env,
      extendEnv: true,
      encoding: 'buffer',
      maxBuffer,
      stripFinalNewline: false,
      verbose: debug
        ? (_line: string, { type, escapedCommand }: Pick<VerboseObject, 'escapedCommand' | 'type'>) => {
            if (type === 'command') debug(`Running ${escapedCommand} in ${cwd}`);
          }
        : 'none',
    });
    return Buffer.from(stdout.buffer, stdout.byteOffset, stdout.byteLength);
  } catch (error) {
    if (!(error instanceof ExecaError)) throw error;
    const { exitCode, isMaxBuffer, shortMessage, stderr: stderrBuffer } = error as ExecaError<{ encoding: 'buffer' }>;
    const stderr = Buffer.from(stderrBuffer).toString('utf8').trim();
    const output = stderr.length > MAX_OUTPUT_LENGTH ? `${stderr.slice(0, MAX_OUTPUT_LENGTH)}…` : stderr;
    throw new GitError(output ? `${shortMessage}\n${output}` : shortMessage, {
      args,
      // execa keeps the exit code of a Git that finished before exceeding `maxBuffer`.
      exitCode: isMaxBuffer ? undefined : exitCode,
      stderr,
      cause: error,
    });
  }
}

/**
 * Runs a Git command and returns its standard output as trimmed text.
 *
 * @param args - The Git arguments.
 * @param options - Options for running the command.
 * @returns The standard output as UTF-8 text without leading and trailing whitespace.
 * @throws {GitError} if Git cannot be started, exits with a non-zero code, or exceeds `maxBuffer`.
 */
export async function git(args: readonly string[], options: GitOptions = {}): Promise<string> {
  return (await gitBuffer(args, options)).toString('utf8').trim();
}

/**
 * Runs a Git command and reports whether it exited with code 0.
 *
 * Only a non-zero exit code counts as failure; it is passed to `debug`.
 *
 * @param args - The Git arguments.
 * @param options - Options for running the command.
 * @returns `true` if the command exited with code 0, `false` for any other exit code.
 * @throws {GitError} if Git cannot be started, is terminated, or exceeds `maxBuffer`.
 */
export async function gitSucceeds(args: readonly string[], options: GitOptions = {}): Promise<boolean> {
  try {
    await gitBuffer(args, options);
    return true;
  } catch (error) {
    if (error instanceof GitError && error.exitCode !== undefined) {
      options.debug?.(error.message);
      return false;
    }
    throw error;
  }
}
