import { cwd } from 'node:process';

import { createFunctionSchema, createValidationFunction, nonEmptyStringSchema } from '@simbo/zodpak';
import { z } from 'zod';

import type { FetchFn, Options, PresetOption } from './platform-check.types.js';

/**
 * The presets that are checked by default: the `node`, `browser` and
 * `universal` configurations of `@simbo/tsconfig`.
 */
export const DEFAULT_PRESETS: readonly PresetOption[] = [
  { config: '@simbo/tsconfig/node', platform: 'node' },
  { config: '@simbo/tsconfig/browser', platform: 'browser' },
  { config: '@simbo/tsconfig/universal', platform: 'universal' },
];

const DEFAULT_MAX_DATA_AGE = 60;

const platformSchema = z.enum(['node', 'browser', 'universal']);

const droppedNodeLineSchema = z.strictObject({ major: z.number().int().nonnegative(), reason: nonEmptyStringSchema });

const presetSchema = z.strictObject({ config: nonEmptyStringSchema, platform: platformSchema });

const libExceptionSchema = z.strictObject({
  workspace: nonEmptyStringSchema,
  libs: z.array(nonEmptyStringSchema).min(1),
  reason: nonEmptyStringSchema,
});

/**
 * The schema for the options of the platform check.
 */
export const optionsSchema = z.strictObject({
  workingDir: nonEmptyStringSchema.optional().default(() => cwd()),
  date: z
    .date()
    .optional()
    .default(() => new Date()),
  nvmrc: z
    .union([nonEmptyStringSchema, z.literal(false)])
    .optional()
    .default('.nvmrc'),
  droppedNodeLines: z.array(droppedNodeLineSchema).optional().default([]),
  presets: z
    .array(presetSchema)
    .optional()
    .default(() => DEFAULT_PRESETS.map(preset => ({ ...preset }))),
  workspaces: z.boolean().optional().default(true),
  libExceptions: z.array(libExceptionSchema).optional().default([]),
  maxDataAge: z.number().int().nonnegative().optional().default(DEFAULT_MAX_DATA_AGE),
  fetch: createFunctionSchema<FetchFn>()
    .optional()
    .default(() => globalThis.fetch),
  dependencies: z.enum(['own', 'repository']).optional().default('own'),
}) satisfies z.ZodType<Options>;

/**
 * Parses the options of the platform check.
 *
 * @param input - The options to validate.
 * @returns The parsed options with defaults.
 * @throws {ValidationError} If the options are invalid.
 */
export const validateOptions = createValidationFunction(optionsSchema);
