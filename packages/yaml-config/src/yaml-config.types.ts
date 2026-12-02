import type { z } from 'zod';

/**
 * The options of `loadYamlConfig()`.
 *
 * @template S - The zod schema of the configuration.
 */
export interface LoadYamlConfigOptions<S extends z.ZodType> {
  /**
   * The zod schema that validates the parsed configuration.
   */
  schema: S;

  /**
   * The directory to search for a configuration file, and the base of a
   * relative `file`.
   *
   * @default process.cwd()
   */
  cwd?: string;

  /**
   * A configuration file to load instead of searching, relative to `cwd`. It
   * must have the extension `.yml` or `.yaml` and must exist.
   */
  file?: string;

  /**
   * The paths, relative to `cwd` or absolute, that are searched in this order
   * without a `file`. The first existing file is loaded.
   *
   * @default []
   */
  searchPlaces?: readonly string[];
}

/**
 * A loaded configuration file.
 *
 * @template T - The validated configuration.
 */
export interface LoadedYamlConfig<T> {
  /**
   * The validated configuration.
   */
  config: T;

  /**
   * The path of the configuration file relative to `cwd`, such as
   * `./my-tool.config.yml`.
   */
  path: string;
}

/**
 * The details of a configuration error.
 */
export interface ConfigErrorDetails {
  /**
   * The path of the configuration file relative to the working directory.
   */
  path: string;

  /**
   * The error that caused the configuration error, if any.
   */
  cause?: unknown;
}
