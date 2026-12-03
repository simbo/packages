import { cwd } from 'node:process';

import { describe, expect, it } from 'vitest';

import { DEFAULT_PRESETS, validateOptions } from './options-schema.js';

describe('validateOptions()', () => {
  it('applies the defaults', () => {
    const { date, ...options } = validateOptions({});

    expect(date).toBeInstanceOf(Date);
    expect(options).toEqual({
      workingDir: cwd(),
      dependencies: 'own',
      nvmrc: '.nvmrc',
      droppedNodeLines: [],
      presets: DEFAULT_PRESETS,
      workspaces: true,
      libExceptions: [],
      maxDataAge: 60,
      fetch: globalThis.fetch,
    });
  });

  it('checks the presets of @simbo/tsconfig by default', () => {
    expect(DEFAULT_PRESETS.map(preset => preset.config)).toEqual([
      '@simbo/tsconfig/node',
      '@simbo/tsconfig/browser',
      '@simbo/tsconfig/universal',
    ]);
  });

  it('accepts false for nvmrc', () => {
    expect(validateOptions({ nvmrc: false }).nvmrc).toBe(false);
  });

  it('rejects invalid options', () => {
    expect(() => validateOptions({ presets: [{ config: 'a', platform: 'deno' }] })).toThrow();
    expect(() => validateOptions({ libExceptions: [{ workspace: 'a', libs: [], reason: 'b' }] })).toThrow();
    expect(() => validateOptions({ maxDataAge: -1 })).toThrow();
    expect(() => validateOptions({ unknown: true })).toThrow();
  });
});
