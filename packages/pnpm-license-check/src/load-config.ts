import { extname, join, relative, resolve } from 'node:path';
import { cwd as processCwd } from 'node:process';

import { isFile } from '@simbo/accessible';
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
 * Matches a trimmed YAML line without content: a blank line, a comment or a
 * document marker.
 */
const NO_CONTENT_LINE_PATTERN = /^(?:#.*|---|\.\.\.)?$/u;

/**
 * Checks whether YAML has no content: only blank lines, comments and document
 * markers.
 *
 * @param content - The YAML content.
 * @returns Whether there is nothing to parse.
 */
function hasNoContent(content: string): boolean {
  return content.split('\n').every(line => NO_CONTENT_LINE_PATTERN.test(line.trim()));
}

/**
 * Loads a YAML file; a file without content is empty instead of an error.
 *
 * @param filepath - The path of the file.
 * @param content - The content of the file.
 * @returns The parsed content, or `undefined` for a file without content.
 */
function loadYaml(filepath: string, content: string): unknown {
  return hasNoContent(content) ? undefined : defaultLoaders['.yaml'](filepath, content);
}

/**
 * Loads configuration files as YAML, whatever the case of their extension.
 */
const explorer = cosmiconfig('pnpm-license-check', {
  searchStrategy: 'none',
  searchPlaces: SEARCH_PLACES,
  loaders: { '.yml': loadYaml, '.yaml': loadYaml, default: loadYaml },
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
