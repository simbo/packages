import { ConfigError, loadYamlConfig } from '@simbo/yaml-config';

import { configSchema } from './config-schema.js';
import type { LoadConfigOptions, LoadedConfig } from './pnpm-license-check.types.js';

/**
 * The file names that are searched in the working directory, in this order.
 */
const SEARCH_PLACES = ['pnpm-license-check.config.yml', 'pnpm-license-check.config.yaml'];

/**
 * Loads the configuration of the license check from a YAML file.
 *
 * Without a `file`, it searches `pnpm-license-check.config.yml` and
 * `pnpm-license-check.config.yaml` in `cwd`. A configuration file is required,
 * as it holds the allowed licenses.
 *
 * @param options - The directory and an optional file to load.
 * @returns The validated configuration and its path relative to `cwd`.
 * @throws {ConfigError} If there is no configuration file, or it is not YAML, does not exist, or cannot be read, parsed or validated.
 */
export async function loadConfig(options: LoadConfigOptions = {}): Promise<LoadedConfig> {
  const loaded = await loadYamlConfig({ ...options, schema: configSchema, searchPlaces: SEARCH_PLACES });
  if (loaded === undefined) {
    throw new ConfigError(`No configuration file found: ${SEARCH_PLACES.join(' or ')}`, {
      path: `./${SEARCH_PLACES[0]}`,
    });
  }
  return loaded;
}
