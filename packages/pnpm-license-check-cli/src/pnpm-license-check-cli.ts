import { log } from 'node:console';
import { cwd } from 'node:process';

import { clirk } from '@simbo/clirk';
import { findMonorepoRoot } from '@simbo/monorepo-utils';
import { checkLicenses, pnpmLicensesList } from '@simbo/pnpm-license-check';
import { UserFacingError } from '@simbo/user-facing-error';
import { dim } from 'yoctocolors';

import { validateArgs } from './args-schema.js';
import { CLI_CONFIG } from './cli-config.js';
import { createConfigLoader } from './config-loader.js';
import { formatReport } from './report.js';

/**
 * The main entry point for the pnpm License Check CLI.
 *
 * @param workingDir - The working directory to use.
 * @returns The exit code: 0 if all licenses are allowed, 1 if there are violations or stale exceptions.
 */
export async function pnpmLicenseCheckCli(workingDir = cwd()): Promise<number> {
  const { args } = await clirk(CLI_CONFIG);
  const { configFile, filters: filtersArg } = validateArgs(args);

  const rootPath = (await findMonorepoRoot({ workingDir })) ?? workingDir;
  const { config, path } = await createConfigLoader(rootPath)(configFile);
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
  for (const line of formatReport(result)) log(line);

  return result.passed ? 0 : 1;
}
