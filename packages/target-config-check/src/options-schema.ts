import { cwd } from 'node:process';

import { createValidationFunction, nonEmptyStringSchema } from '@simbo/zodpak';
import { z } from 'zod';

import type { Options } from './target-config-check.types.js';

/**
 * The schema for the options of the target configuration check.
 */
export const optionsSchema = z.strictObject({
  workingDir: nonEmptyStringSchema.optional().default(() => cwd()),
}) satisfies z.ZodType<Options>;

/**
 * Parses the options of the target configuration check.
 *
 * @param input - The options to validate.
 * @returns The parsed options with defaults.
 * @throws {ValidationError} If the options are invalid.
 */
export const validateOptions = createValidationFunction(optionsSchema);
