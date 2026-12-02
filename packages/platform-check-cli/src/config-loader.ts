import { extname, relative, resolve } from 'node:path';

import { UserFacingError } from '@simbo/user-facing-error';
import { cosmiconfig } from 'cosmiconfig';

import { validateConfig } from './config-schema.js';
import type { Config, ValidatedConfig } from './platform-check-cli.types.js';

/**
 * The file extensions of supported configuration files.
 */
const CONFIG_EXTENSIONS = new Set(['.yml', '.yaml']);

/**
 * Creates a config loader function for the platform check.
 *
 * @param rootPath - The absolute path to the repository root.
 * @returns A function that loads the configuration and the path it was loaded from.
 */
export function createConfigLoader(
  rootPath: string,
): (filePath?: string) => Promise<{ config: ValidatedConfig; path: string | undefined }> {
  const explorer = cosmiconfig('platform-check', {
    searchStrategy: 'none',
    searchPlaces: ['platform-check.config.yml', 'platform-check.config.yaml'],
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
   * Loads the platform check configuration.
   *
   * @param filePath - The path to a specific configuration file. Defaults to a list of fallbacks.
   * @returns The configuration and its path relative to the root, if a file was found.
   */
  return async (filePath?: string) => {
    if (filePath && !CONFIG_EXTENSIONS.has(extname(filePath).toLowerCase())) {
      throw new UserFacingError(`The config file must be a YAML file (.yml or .yaml): ${filePath}`);
    }
    const result = filePath ? await explorer.load(resolve(rootPath, filePath)) : await explorer.search(rootPath);
    return result?.config
      ? { config: result.config as ValidatedConfig, path: `./${relative(rootPath, result.filepath)}` }
      : { config: validateConfig({}), path: undefined };
  };
}
