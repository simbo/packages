import { optionsSchema } from '@simbo/platform-check';
import { createValidationFunction } from '@simbo/zodpak';

import type { Config } from './platform-check-cli.types.js';

/**
 * The configuration schema: the options of `@simbo/platform-check` without
 * the working directory, the date and the fetch function.
 */
export const configSchema = optionsSchema.omit({ workingDir: true, date: true, fetch: true });

/**
 * A helper function to define the configuration object with proper types.
 *
 * @param config - The configuration object to define.
 * @returns The defined configuration object.
 */
export const defineConfig = (config: Config): Config => config;

/**
 * Validates the user configuration object.
 * If validation fails, a user-friendly ValidationError is thrown.
 *
 * @param input - The input to validate.
 * @returns The validated output.
 * @throws {ValidationError} If the input is invalid.
 */
export const validateConfig = createValidationFunction(configSchema);
