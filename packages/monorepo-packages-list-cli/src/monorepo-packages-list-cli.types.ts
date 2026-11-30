import type { z } from 'zod';

import type { configSchema } from './config-schema.js';

/**
 * The user configuration object.
 */
export type Config = z.input<typeof configSchema>;

/**
 * The parsed and validated configuration object.
 */
export type ValidatedConfig = z.output<typeof configSchema>;
