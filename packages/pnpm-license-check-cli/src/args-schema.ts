import { createValidationFunction, nonEmptyStringOrArrayOfStringsSchema } from '@simbo/zodpak';
import { z } from 'zod';

const argsSchema = z
  .looseObject({
    /**
     * The config file argument should be a single file path.
     * If multiple file paths are given, only the first one is taken.
     */
    config: nonEmptyStringOrArrayOfStringsSchema
      .optional()
      .transform(value => (Array.isArray(value) ? value[0] : value)),

    /**
     * One or more pnpm filters that replace the filters of the configuration.
     */
    filter: nonEmptyStringOrArrayOfStringsSchema
      .optional()
      .transform(value => (typeof value === 'string' ? [value] : value)),
  })
  .transform(value => ({
    configFile: value.config,
    filters: value.filter,
  }));

/**
 * Validates the CLI arguments parsed by minimist.
 * If validation fails, a user-friendly ValidationError is thrown.
 *
 * @param input - The input to validate.
 * @returns The validated output.
 * @throws {ValidationError} If the input is invalid.
 */
export const validateArgs = createValidationFunction(argsSchema);
