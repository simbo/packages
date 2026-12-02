import { describe, expect, it } from 'vitest';

import { defineConfig, validateConfig } from './config-schema.js';

describe('validateConfig()', () => {
  it('applies the defaults of the library', () => {
    expect(validateConfig({})).toMatchObject({ nvmrc: '.nvmrc', workspaces: true, maxDataAge: 60 });
  });

  it('rejects the options that the CLI sets itself', () => {
    expect(() => validateConfig({ workingDir: '/' })).toThrow();
    expect(() => validateConfig({ date: new Date() })).toThrow();
  });
});

describe('defineConfig()', () => {
  it('returns the configuration', () => {
    const config = { droppedNodeLines: [{ major: 22, reason: 'early' }] };

    expect(defineConfig(config)).toBe(config);
  });
});
