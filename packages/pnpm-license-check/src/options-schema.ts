import { createValidationFunction, nonEmptyStringSchema } from '@simbo/zodpak';
import { validRange } from 'semver';
import spdxSatisfies from 'spdx-satisfies';
import { z } from 'zod';

import type { LicenseCheckOptions } from './pnpm-license-check.types.js';

/**
 * Whether a license can be allowed: an SPDX identifier, optionally with an
 * exception, but not an `AND` or `OR` expression.
 *
 * @param license - The license.
 * @returns `true` if the license can be allowed.
 */
function isAllowableLicense(license: string): boolean {
  try {
    return spdxSatisfies(license, [license]);
  } catch {
    return false;
  }
}

const allowedLicenseSchema = nonEmptyStringSchema.refine(isAllowableLicense, {
  error: issue => `Expected an SPDX identifier without AND or OR, received "${String(issue.input)}"`,
});

const exceptionSchema = z.strictObject({
  name: nonEmptyStringSchema,
  range: nonEmptyStringSchema.refine(range => validRange(range) !== null, {
    error: issue => `Expected a semver range, received "${String(issue.input)}"`,
  }),
  reason: nonEmptyStringSchema,
});

/**
 * The schema for the options of the license check.
 */
export const optionsSchema = z.strictObject({
  allow: z.array(allowedLicenseSchema).min(1, 'Expected at least one allowed license'),
  exceptions: z.array(exceptionSchema).optional().default([]),
}) satisfies z.ZodType<LicenseCheckOptions>;

/**
 * Parses the options of the license check.
 *
 * @param input - The options to validate.
 * @returns The parsed options with defaults.
 * @throws {ValidationError} If the options are invalid.
 */
export const validateOptions = createValidationFunction(optionsSchema);
