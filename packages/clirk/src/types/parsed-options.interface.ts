import type { z } from 'zod';

import type { optionsSchema } from '../schemas/options-schema.js';

/**
 * The options of `clirk()` after validation, with defaults applied.
 */
export type ParsedOptions = z.output<typeof optionsSchema>;
