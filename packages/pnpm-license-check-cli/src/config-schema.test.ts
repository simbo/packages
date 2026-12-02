import { describe, expect, it } from 'vitest';

import { defineConfig, validateConfig } from './config-schema.js';

describe('validateConfig()', () => {
  it('applies the defaults', () => {
    expect(validateConfig({ allow: ['MIT'] })).toEqual({ allow: ['MIT'], exceptions: [], filters: [] });
  });

  it('accepts filters and exceptions', () => {
    const config = {
      allow: ['MIT'],
      filters: ['./packages/*'],
      exceptions: [{ name: 'a', range: '^1.0.0', reason: 'Approved.' }],
    };

    expect(validateConfig(config)).toEqual(config);
  });

  it('rejects invalid configurations', () => {
    expect(() => validateConfig({})).toThrow();
    expect(() => validateConfig({ allow: ['MIT'], filters: [''] })).toThrow();
    expect(() => validateConfig({ allow: ['MIT'], dev: true })).toThrow();
  });
});

describe('defineConfig()', () => {
  it('returns the configuration', () => {
    const config = { allow: ['MIT'] };

    expect(defineConfig(config)).toBe(config);
  });
});
