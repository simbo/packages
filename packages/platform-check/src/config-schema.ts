import { createValidationFunction } from '@simbo/zodpak';
import type { z } from 'zod';

import { optionsSchema } from './options-schema.js';
import type { Config, ValidatedConfig } from './platform-check.types.js';

/**
 * The schema for the options that a configuration file may contain: the
 * options of the platform check without the working directory, the date and
 * the fetch function.
 */
export const configSchema = optionsSchema.omit({
  workingDir: true,
  date: true,
  fetch: true,
  dependencies: true,
}) satisfies z.ZodType<ValidatedConfig, Config>;

/**
 * Parses the options of a configuration file.
 *
 * @param input - The configuration to validate.
 * @returns The parsed configuration with defaults.
 * @throws {ValidationError} If the configuration is invalid.
 */
export const validateConfig = createValidationFunction(configSchema);
