import { log } from 'node:console';
import { cwd } from 'node:process';

import { clirk } from '@simbo/clirk';
import { targetConfigCheck, TargetConfigFileError } from '@simbo/target-config-check';
import { UserFacingError } from '@simbo/user-facing-error';

import { validateArgs } from './args-schema.js';
import { CLI_CONFIG } from './cli-config.js';
import { formatReport } from './report.js';

/**
 * The main entry point for the Target Config Check CLI.
 *
 * @param workingDir - The working directory to use.
 * @returns The exit code: 0 if every package matches its target, 1 if there are findings.
 * @throws {UserFacingError} If a file that the check needs is missing or cannot be parsed.
 */
export async function targetConfigCheckCli(workingDir = cwd()): Promise<number> {
  const { args } = await clirk(CLI_CONFIG);
  const { json } = validateArgs(args);

  const result = await targetConfigCheck({ workingDir }).catch((error: unknown) => {
    throw toUserFacingError(error);
  });

  if (json) {
    log(JSON.stringify(result, undefined, 2));
  } else {
    for (const line of formatReport(result)) log(line);
  }

  return result.findings.length > 0 ? 1 : 0;
}

/**
 * Turns an error about a file of the checked repository into an error for the user.
 *
 * @param error - The error from the check.
 * @returns A user-facing error for a file error, else the error itself.
 */
function toUserFacingError(error: unknown): unknown {
  if (!(error instanceof TargetConfigFileError)) return error;
  return error.cause === undefined
    ? new UserFacingError(error.message, { cause: error })
    : UserFacingError.from(error.cause, error.message);
}
