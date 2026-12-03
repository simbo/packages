import { createValidationFunction } from '@simbo/zodpak';
import { z } from 'zod';

import type { CliArgs } from './package-archive-cli.types.js';

/**
 * The default tag template: the full package name, a slash and the version
 * with a `v`, such as `@scope/name/v1.2.3`.
 */
export const DEFAULT_TAG_FORMAT = '{name}/v{version}';

const argsSchema = z
  .looseObject({
    /**
     * The command and the tag.
     */
    _: z.tuple([z.enum(['check', 'publish']), z.string().min(1)], {
      error: 'Expected a command, check or publish, and a tag.',
    }),

    /**
     * The repository.
     */
    repo: z.string().min(1).optional(),

    /**
     * The tag template.
     */
    'tag-format': z.string().min(1).optional().default(DEFAULT_TAG_FORMAT),

    /**
     * The registry.
     */
    registry: z.string().min(1).optional(),
  })
  .transform((value): CliArgs => ({
    command: value._[0],
    tag: value._[1],
    repo: value.repo,
    tagFormat: value['tag-format'],
    registry: value.registry,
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
