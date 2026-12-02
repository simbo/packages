import { loadYamlConfig } from '@simbo/yaml-config';

import { configSchema, validateConfig } from './config-schema.js';
import type { LoadConfigOptions, LoadedConfig } from './platform-check.types.js';

/**
 * The file names that are searched in the working directory, in this order.
 */
const SEARCH_PLACES = ['platform-check.config.yml', 'platform-check.config.yaml'];

/**
 * Loads the configuration of the platform check from a YAML file.
 *
 * Without a `file`, it searches `platform-check.config.yml` and
 * `platform-check.config.yaml` in `cwd`. Without a configuration file, it
 * returns the defaults. A file without content, such as one with only
 * comments, is a configuration with the defaults.
 *
 * @param options - The directory and an optional file to load.
 * @returns The validated configuration and its path relative to `cwd`.
 * @throws {ConfigError} If the file is not YAML, does not exist, or cannot be read, parsed or validated.
 */
export async function loadConfig(options: LoadConfigOptions = {}): Promise<LoadedConfig> {
  const loaded = await loadYamlConfig({ ...options, schema: configSchema, searchPlaces: SEARCH_PLACES });
  return loaded ?? { config: validateConfig({}), path: undefined };
}
