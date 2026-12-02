import { createValidationFunction } from '@simbo/zodpak';
import { z } from 'zod';

const argsSchema = z
  .looseObject({
    /**
     * Whether to print the result as JSON.
     */
    json: z.boolean().optional().default(false),
  })
  .transform(value => ({
    json: value.json,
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
