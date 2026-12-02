import { optionsSchema } from '@simbo/pnpm-license-check';
import { createValidationFunction, nonEmptyStringSchema } from '@simbo/zodpak';
import { z } from 'zod';

/**
 * The configuration schema: the options of `checkLicenses()` and the pnpm
 * filters that select the workspaces.
 */
export const configSchema = optionsSchema.extend({
  filters: z.array(nonEmptyStringSchema).optional().default([]),
});

/**
 * Validates the user configuration object.
 * If validation fails, a user-friendly ValidationError is thrown.
 *
 * @param input - The input to validate.
 * @returns The validated output.
 * @throws {ValidationError} If the input is invalid.
 */
export const validateConfig = createValidationFunction(configSchema);
