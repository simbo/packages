import { createValidationFunction } from '@simbo/zodpak';

import { packageJsonSchema } from './package-json-schema.js';

/**
 * Validates the fields of the CLI's package.json that clirk requires.
 *
 * @param input - The package.json to validate.
 * @returns The validated fields.
 * @throws {ValidationError} If the package.json is invalid.
 */
export const validatePackageJson = createValidationFunction(packageJsonSchema);
