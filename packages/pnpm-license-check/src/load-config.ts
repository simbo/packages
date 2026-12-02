import { stat } from 'node:fs/promises';
import { extname, join, relative, resolve } from 'node:path';
import { cwd as processCwd } from 'node:process';

import { cosmiconfig, defaultLoaders } from 'cosmiconfig';

import { ConfigError } from './config-error.js';
import { validateConfig } from './config-schema.js';
import type { LoadConfigOptions, LoadedConfig } from './pnpm-license-check.types.js';

/**
 * The file names that are searched in the working directory, in this order.
 */
const SEARCH_PLACES = ['pnpm-license-check.config.yml', 'pnpm-license-check.config.yaml'];

/**
 * The extensions of YAML files.
 */
const YAML_EXTENSIONS = new Set(['.yml', '.yaml']);

/**
 * Loads configuration files as YAML, whatever the case of their extension.
 */
const explorer = cosmiconfig('pnpm-license-check', {
  searchStrategy: 'none',
  searchPlaces: SEARCH_PLACES,
  loaders: { default: defaultLoaders['.yaml'] },
  cache: false,
});

/**
 * Loads the configuration of the license check from a YAML file.
 *
 * Without a `file`, it searches `pnpm-license-check.config.yml` and
 * `pnpm-license-check.config.yaml` in `cwd`. A configuration file is required,
 * as it holds the allowed licenses.
 *
 * @param options - The directory and an optional file to load.
 * @returns The validated configuration and its path relative to `cwd`.
 * @throws {ConfigError} If there is no configuration file, or it is not YAML, does not exist, or cannot be parsed or validated.
 */
export async function loadConfig(options: LoadConfigOptions = {}): Promise<LoadedConfig> {
  const { cwd = processCwd(), file } = options;
  const filePath = file === undefined ? await findConfigFile(cwd) : resolve(cwd, file);
  if (filePath === undefined) {
    throw new ConfigError(`No configuration file found: ${SEARCH_PLACES.join(' or ')}`, {
      path: `./${SEARCH_PLACES[0]}`,
    });
  }
  const path = `./${relative(cwd, filePath)}`;
  if (file !== undefined && !YAML_EXTENSIONS.has(extname(file).toLowerCase())) {
    throw new ConfigError(`The config file must be a YAML file (.yml or .yaml): ${file}`, { path });
  }
  if (file !== undefined && !(await isFile(filePath))) {
    throw new ConfigError(`The config file was not found: ${file}`, { path });
  }
  try {
    const result = await explorer.load(filePath);
    return { config: validateConfig(result?.config ?? {}), path };
  } catch (error) {
    throw new ConfigError(`Failed to parse the config file: ${path}`, { path, cause: error });
  }
}

/**
 * Finds the first configuration file in a directory.
 *
 * @param directory - The directory to search.
 * @returns The absolute path of the file, or `undefined` if there is none.
 */
async function findConfigFile(directory: string): Promise<string | undefined> {
  for (const place of SEARCH_PLACES) {
    const filePath = join(directory, place);
    if (await isFile(filePath)) return filePath;
  }
  return undefined;
}

/**
 * Checks whether a path is a file.
 *
 * @param filePath - The path to check.
 * @returns Whether the path exists and is a file.
 */
async function isFile(filePath: string): Promise<boolean> {
  try {
    return (await stat(filePath)).isFile();
  } catch {
    return false;
  }
}
