import { readFile } from 'node:fs/promises';
import { extname, relative, resolve } from 'node:path';
import { cwd as processCwd } from 'node:process';

import { isFile } from '@simbo/accessible';
import { createValidationFunction } from '@simbo/zodpak';
import { parse } from 'yaml';
import type { z } from 'zod';

import { ConfigError } from './config-error.js';
import type { LoadedYamlConfig, LoadYamlConfigOptions } from './yaml-config.types.js';

/**
 * The extensions of YAML files.
 */
const YAML_EXTENSIONS = new Set(['.yml', '.yaml']);

/**
 * The options of the YAML parser: merge keys (`<<`) are resolved, and warnings
 * are neither printed nor emitted as process warnings.
 */
const PARSE_OPTIONS = { merge: true, logLevel: 'error' } as const;

/**
 * Loads a YAML configuration file and validates it with a zod schema.
 *
 * Without a `file`, it loads the first existing file of `searchPlaces` in
 * `cwd`. A file without content, such as one with only comments or a document
 * marker, is validated as an empty object, so that the schema can apply its
 * defaults. Merge keys (`<<`) are resolved.
 *
 * @param options - The schema, the directory, and the file or the places to search.
 * @returns The validated configuration and its path relative to `cwd`, or `undefined` if no file was found.
 * @throws {ConfigError} If the file is not YAML, does not exist, or cannot be read, parsed, or validated.
 */
export async function loadYamlConfig<S extends z.ZodType>(
  options: LoadYamlConfigOptions<S>,
): Promise<LoadedYamlConfig<z.output<S>> | undefined> {
  const { schema, cwd = processCwd(), file, searchPlaces = [] } = options;
  const filePath = file === undefined ? await findFile(cwd, searchPlaces) : resolve(cwd, file);
  if (filePath === undefined) return undefined;
  const path = `./${relative(cwd, filePath)}`;
  if (file !== undefined && !YAML_EXTENSIONS.has(extname(file).toLowerCase())) {
    throw new ConfigError(`The config file must be a YAML file (.yml or .yaml): ${file}`, { path });
  }
  if (file !== undefined && !(await isFile(filePath))) {
    throw new ConfigError(`The config file was not found: ${file}`, { path });
  }
  let source: string;
  try {
    source = await readFile(filePath, 'utf8');
  } catch (error) {
    throw new ConfigError(`Failed to read the config file: ${path}`, { path, cause: error });
  }
  try {
    const content: unknown = parse(source, PARSE_OPTIONS);
    return { config: createValidationFunction(schema)(content ?? {}), path };
  } catch (error) {
    throw new ConfigError(`Failed to parse the config file: ${path}`, { path, cause: error });
  }
}

/**
 * Finds the first existing file of the search places in a directory.
 *
 * @param directory - The directory to search.
 * @param searchPlaces - The file names to search, in order.
 * @returns The absolute path of the file, or `undefined` if there is none.
 */
async function findFile(directory: string, searchPlaces: readonly string[]): Promise<string | undefined> {
  for (const place of searchPlaces) {
    const filePath = resolve(directory, place);
    if (await isFile(filePath)) return filePath;
  }
  return undefined;
}
