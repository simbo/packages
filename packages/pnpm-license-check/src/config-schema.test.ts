import { describe, expect, it } from 'vitest';

import { validateConfig } from './config-schema.js';

describe('validateConfig()', () => {
  it('applies the defaults', () => {
    expect(validateConfig({ allow: ['MIT'] })).toEqual({ allow: ['MIT'], exceptions: [], filters: [] });
  });

  it('accepts filters', () => {
    expect(validateConfig({ allow: ['MIT'], filters: ['./packages/*', '!docs'] }).filters).toEqual([
      './packages/*',
      '!docs',
    ]);
  });

  it('rejects invalid configurations', () => {
    expect(() => validateConfig({})).toThrow();
    expect(() => validateConfig({ allow: ['MIT'], filters: [''] })).toThrow();
    expect(() => validateConfig({ allow: ['MIT'], dev: true })).toThrow();
  });
});
