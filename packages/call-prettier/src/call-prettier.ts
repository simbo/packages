import { cwd } from 'node:process';

import { isExecutableFile } from '@simbo/accessible';
import { execFile } from '@simbo/exec-file';
import { findBin } from '@simbo/find-bin';
import type { SetRequired } from 'type-fest';

import type { Options } from './call-prettier.types.js';

/**
 * Calls Prettier on files matching the provided glob pattern.
 *
 * @param glob - The prettier file glob pattern to match the target files.
 * @param options - The options for calling Prettier.
 * @throws {Error} If the Prettier binary cannot be found.
 * @throws {ExecFileError} If Prettier cannot be started or fails, for example on unformatted files in 'check' mode.
 * @throws {TypeError} If the provided mode is not 'write' or 'check'.
 */
export async function callPrettier(glob: string, options: Options = {}): Promise<void> {
  const { workingDir = cwd(), mode = 'write', disableIgnores = false } = options;

  if (mode !== 'write' && (mode as string) !== 'check') {
    throw new TypeError(`Invalid mode '${mode}'. Expected 'write' or 'check'.`);
  }

  const binPath = await getPrettierBinPath({ ...options, workingDir });
  // If this is undefined, we can just return, as exceptions have been handled.
  if (!binPath) return;

  const args = [...(disableIgnores ? ['--ignore-path', ''] : []), `--${mode}`, glob];

  await execFile(binPath, args, { cwd: workingDir });
}

/**
 * Gets the path to the Prettier binary.
 *
 * @param options - The options for finding the Prettier binary.
 * @returns The path to the Prettier binary, or undefined if not found.
 */
async function getPrettierBinPath(options: SetRequired<Options, 'workingDir'>): Promise<string | undefined> {
  const { workingDir, binPath: binPathOption, throwIfNotFound = true } = options;

  if (typeof binPathOption === 'string') {
    if (await isExecutableFile(binPathOption)) {
      return binPathOption;
    }
    if (throwIfNotFound) {
      throw new Error(`The provided prettier binary path '${binPathOption}' is not executable.`);
    }
    return undefined;
  }

  const binPath = await findBin('prettier', { workingDir });

  if (!binPath) {
    if (throwIfNotFound) {
      throw new Error('Could not determine Prettier binary path.');
    }
    return;
  }

  return binPath;
}
