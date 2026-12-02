import type { Finding } from './target-config-check.types.js';

/**
 * A finding of a single package, before the package path is added.
 */
export type Problem = Omit<Finding, 'workspace'>;
