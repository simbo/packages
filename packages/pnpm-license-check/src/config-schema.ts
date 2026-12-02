import { createValidationFunction, nonEmptyStringSchema } from '@simbo/zodpak';
import { z } from 'zod';

import { optionsSchema } from './options-schema.js';
import type { LicenseCheckConfig } from './pnpm-license-check.types.js';

/**
 * The schema for the content of a configuration file: the options of the
 * license check and the pnpm filters that select the workspaces.
 */
export const configSchema = optionsSchema.extend({
  filters: z.array(nonEmptyStringSchema).optional().default([]),
}) satisfies z.ZodType<LicenseCheckConfig>;

/**
 * Parses the content of a configuration file.
 *
 * @param input - The content to validate.
 * @returns The parsed configuration with defaults.
 * @throws {ValidationError} If the configuration is invalid.
 */
export const validateConfig = createValidationFunction(configSchema);
