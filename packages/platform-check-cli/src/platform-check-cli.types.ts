import type { Finding } from '@simbo/platform-check';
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

/**
 * Findings with the same check, change and message.
 */
export interface FindingGroup extends Omit<Finding, 'subject'> {
  /**
   * The subjects of the findings, in the order they were found.
   */
  subjects: string[];
}
