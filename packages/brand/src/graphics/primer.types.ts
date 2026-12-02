import type { PRIMER_TOKENS } from './primer.ts';

/**
 * The themes of Primer that generic graphics follow.
 */
export type Theme = 'light' | 'dark';

/**
 * A functional color token of Primer that generic graphics use.
 */
export type PrimerToken = (typeof PRIMER_TOKENS)[number];
