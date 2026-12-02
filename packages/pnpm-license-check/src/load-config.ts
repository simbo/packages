import { extname, relative, resolve } from 'node:path';
import { cwd as processCwd } from 'node:process';

import { UserFacingError } from '@simbo/user-facing-error';
import { cosmiconfig } from 'cosmiconfig';

import { validateConfig } from './config-schema.js';
import type { LoadConfigOptions, LoadedConfig } from './pnpm-license-check.types.js';

/**
 * The file names that are searched, in this order.
 */
const SEARCH_PLACES = ['pnpm-license-check.config.yml', 'pnpm-license-check.config.yaml'];

/**
 * The extensions of YAML files.
 */
const YAML_EXTENSIONS = new Set(['.yml', '.yaml']);

/**
 * Loads and validates a YAML configuration file of the license check.
 *
 * Without `file`, it searches `pnpm-license-check.config.yml` and `.yaml` in
 * `cwd`. A configuration file is required, as it holds the allowed licenses.
 *
 * @param options - Where to search, or which file to load.
 * @returns The validated configuration and its path relative to `cwd`.
 * @throws {UserFacingError} If no configuration file is found, or it is not YAML, empty or invalid.
 */
export async function loadConfig(options: LoadConfigOptions = {}): Promise<LoadedConfig> {
  const { cwd = processCwd(), file } = options;

  if (file !== undefined && !YAML_EXTENSIONS.has(extname(file))) {
    throw new UserFacingError(`The config file must be a YAML file (.yml or .yaml): ${file}`);
  }

  const explorer = cosmiconfig('pnpm-license-check', { searchStrategy: 'none', searchPlaces: SEARCH_PLACES });
  const result = file === undefined ? await explorer.search(cwd) : await explorer.load(resolve(cwd, file));

  if (result === null) {
    throw new UserFacingError('No configuration file found.', `Create ${SEARCH_PLACES[0]} with the allowed licenses.`);
  }
  const path = `./${relative(cwd, result.filepath)}`;
  if (result.isEmpty === true) {
    throw new UserFacingError(`The config file is empty: ${path}`);
  }

  try {
    return { config: validateConfig(result.config), path };
  } catch (error) {
    throw UserFacingError.from(error, `Failed to parse the config file: ${path}`);
  }
}
