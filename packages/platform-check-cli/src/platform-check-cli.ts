import { log } from 'node:console';
import { cwd } from 'node:process';

import { clirk } from '@simbo/clirk';
import { findUpPackage } from '@simbo/find-up-package';
import { findMonorepoRoot } from '@simbo/monorepo-utils';
import { ConfigError, loadConfig, platformCheck } from '@simbo/platform-check';
import { UserFacingError } from '@simbo/user-facing-error';
import { dim } from 'yoctocolors';

import { validateArgs } from './args-schema.js';
import { CLI_CONFIG } from './cli-config.js';
import { formatReport } from './report.js';

/**
 * The main entry point for the Platform Check CLI.
 *
 * @param workingDir - The working directory to use.
 * @returns The exit code: 0 if everything is current, 1 if there are findings.
 */
export async function platformCheckCli(workingDir = cwd()): Promise<number> {
  const { args } = await clirk(CLI_CONFIG);
  const { configFile, json } = validateArgs(args);

  const rootPath =
    (await findMonorepoRoot({ workingDir })) ?? (await findUpPackage({ workingDir }))?.path ?? workingDir;
  const { config, path } = await loadConfig({ cwd: rootPath, file: configFile }).catch((error: unknown) => {
    throw toUserFacingError(error);
  });

  const result = await platformCheck({ ...config, workingDir: rootPath });

  if (json) {
    log(JSON.stringify(result, undefined, 2));
  } else {
    log(
      dim(path === undefined ? 'No configuration file found, using the defaults.' : `Using configuration from ${path}`),
    );
    const lines = formatReport(result);
    for (const line of lines) log(line);
  }

  return result.findings.length > 0 ? 1 : 0;
}

/**
 * Turns a configuration error into an error for the user.
 *
 * @param error - The error from loading the configuration.
 * @returns A user-facing error for a configuration error, else the error itself.
 */
function toUserFacingError(error: unknown): unknown {
  if (!(error instanceof ConfigError)) return error;
  return error.cause === undefined
    ? new UserFacingError(error.message, { cause: error })
    : UserFacingError.from(error.cause, error.message);
}
