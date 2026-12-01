import { log } from 'node:console';
import { cwd } from 'node:process';

import { clirk } from '@simbo/clirk';
import { findMonorepoRoot } from '@simbo/monorepo-utils';
import { getTypeScriptEsLibs, platformCheck } from '@simbo/platform-check';
import { dim } from 'yoctocolors';

import { validateArgs } from './args-schema.js';
import { CLI_CONFIG } from './cli-config.js';
import { createConfigLoader } from './config-loader.js';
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

  const rootPath = (await findMonorepoRoot({ workingDir })) ?? workingDir;
  const { config, path } = await createConfigLoader(rootPath)(configFile);

  const result = await platformCheck({ ...config, workingDir: rootPath });

  if (json) {
    log(JSON.stringify(result, undefined, 2));
  } else {
    log(
      dim(path === undefined ? 'No configuration file found, using the defaults.' : `Using configuration from ${path}`),
    );
    const lines = formatReport(result, await getTypeScriptEsLibs());
    for (const line of lines) log(line);
  }

  return result.findings.length > 0 ? 1 : 0;
}
