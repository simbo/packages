import { extname, relative, resolve } from 'node:path';

import { UserFacingError } from '@simbo/user-facing-error';
import { cosmiconfig } from 'cosmiconfig';

import { validateConfig } from './config-schema.js';
import type { Config, ValidatedConfig } from './pnpm-license-check-cli.types.js';

/**
 * The file names that are searched in the root, in this order.
 */
const SEARCH_PLACES = ['pnpm-license-check.config.yml', 'pnpm-license-check.config.yaml'];

/**
 * The extensions of YAML files.
 */
const YAML_EXTENSIONS = new Set(['.yml', '.yaml']);

/**
 * Creates a config loader function for the license check.
 *
 * @param rootPath - The absolute path to the repository root.
 * @returns A function that loads the configuration and the path it was loaded from.
 */
export function createConfigLoader(
  rootPath: string,
): (filePath?: string) => Promise<{ config: ValidatedConfig; path: string }> {
  const explorer = cosmiconfig('pnpm-license-check', {
    searchStrategy: 'none',
    searchPlaces: SEARCH_PLACES,
    // Loaded configs are transformed by zod schema validation
    transform: result => {
      if (result?.config) {
        try {
          result.config = validateConfig(result.config as Config);
        } catch (error) {
          throw UserFacingError.from(
            error,
            `Failed to parse the config file: ./${relative(rootPath, result.filepath)}`,
          );
        }
      }
      return result;
    },
  });

  /**
   * Loads the license check configuration.
   *
   * @param filePath - The path to a specific YAML configuration file. Defaults to a list of fallbacks.
   * @returns The configuration and its path relative to the root.
   * @throws {UserFacingError} If no configuration file is found, or it is not YAML or invalid.
   */
  return async (filePath?: string) => {
    if (filePath && !YAML_EXTENSIONS.has(extname(filePath))) {
      throw new UserFacingError(`The config file must be a YAML file (.yml or .yaml): ${filePath}`);
    }
    const result = filePath ? await explorer.load(resolve(rootPath, filePath)) : await explorer.search(rootPath);
    if (!result?.config) {
      throw new UserFacingError(
        filePath ? `The config file is empty: ${filePath}` : 'No configuration file found.',
        `Create ${SEARCH_PLACES[0]} with the allowed licenses, or pass one with --config.`,
      );
    }
    return { config: result.config as ValidatedConfig, path: `./${relative(rootPath, result.filepath)}` };
  };
}
