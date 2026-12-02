import { optionsSchema } from '@simbo/pnpm-license-check';
import { createValidationFunction, nonEmptyStringSchema } from '@simbo/zodpak';
import { z } from 'zod';

import type { Config } from './pnpm-license-check-cli.types.js';

/**
 * The configuration schema: the options of `checkLicenses()` and the pnpm
 * filters that select the workspaces.
 */
export const configSchema = optionsSchema.extend({
  filters: z.array(nonEmptyStringSchema).optional().default([]),
});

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
