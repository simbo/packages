import { nonEmptyStringSchema } from '@simbo/zodpak';
import { z } from 'zod';

import type { LicensesReport } from './pnpm-license-check.types.js';

const entrySchema = z.looseObject({
  name: nonEmptyStringSchema,
  versions: z.array(nonEmptyStringSchema).min(1),
  license: z.string(),
});

/**
 * The schema for the output of `pnpm licenses list --json`.
 */
export const licensesReportSchema = z.record(z.string(), z.array(entrySchema)) satisfies z.ZodType<LicensesReport>;

/**
 * Parses the output of `pnpm licenses list --json`.
 *
 * @param input - The parsed JSON output.
 * @returns The validated report.
 * @throws {Error} If the output does not have the expected format.
 */
export function parseLicensesReport(input: unknown): LicensesReport {
  const result = licensesReportSchema.safeParse(input);
  if (!result.success) {
    throw new Error(`Unexpected format of the pnpm licenses report:\n${z.prettifyError(result.error)}`, {
      cause: result.error,
    });
  }
  return result.data;
}
