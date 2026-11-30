import type { z } from 'zod';

import type { minimistOptionsSchema } from '../schemas/minimist-options-schema.js';

/**
 * The minimist options after validation, with defaults applied and strings turned into arrays.
 */
export type ParsedMinimistOptions = z.output<typeof minimistOptionsSchema>;
