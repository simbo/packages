import { log } from 'node:console';
import { cwd } from 'node:process';

import { clirk } from '@simbo/clirk';
import { findUpPackage } from '@simbo/find-up-package';
import { findMonorepoRoot } from '@simbo/monorepo-utils';
import { checkLicenses, ConfigError, loadConfig, pnpmLicensesList } from '@simbo/pnpm-license-check';
import { UserFacingError } from '@simbo/user-facing-error';
import { dim } from 'yoctocolors';

import { validateArgs } from './args-schema.js';
import { CLI_CONFIG } from './cli-config.js';
import { formatReport } from './report.js';

/**
 * The main entry point for the pnpm License Check CLI.
 *
 * @param workingDir - The working directory to use.
 * @returns The exit code: 0 if all licenses are allowed, 1 if there are violations or stale exceptions.
 * @throws {UserFacingError} If the configuration is invalid, pnpm fails, or pnpm lists no package versions.
 */
export async function pnpmLicenseCheckCli(workingDir = cwd()): Promise<number> {
  const { args } = await clirk(CLI_CONFIG);
  const { configFile, filters: filtersArg } = validateArgs(args);

  const rootPath =
    (await findMonorepoRoot({ workingDir })) ?? (await findUpPackage({ workingDir }))?.path ?? workingDir;
  const { config, path } = await loadConfig({ cwd: rootPath, file: configFile }).catch((error: unknown) => {
    throw toUserFacingError(error);
  });
  const { filters: filtersConfig, ...options } = config;
  const filters = filtersArg ?? filtersConfig;

  log(dim(`Using configuration from ${path}`));

  let report;
  try {
    report = await pnpmLicensesList({ cwd: rootPath, filters, prod: true });
  } catch (error) {
    throw UserFacingError.from(error, 'Failed to list the licenses with pnpm');
  }

  const result = checkLicenses(report, options);
  if (result.packages.length === 0) {
    throw new UserFacingError(
      'pnpm listed no package versions.',
      filters.length === 0
        ? 'Configure filters that select the workspaces to check.'
        : 'Check that the filters select workspaces with production dependencies.',
    );
  }
  for (const line of formatReport(result)) log(line);

  return result.passed ? 0 : 1;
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
