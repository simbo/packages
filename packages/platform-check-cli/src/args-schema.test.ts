import { describe, expect, it } from 'vitest';

import { validateArgs } from './args-schema.js';

describe('validateArgs()', () => {
  it('applies the defaults', () => {
    expect(validateArgs({ _: [] })).toEqual({ configFile: undefined, json: false });
  });

  it('takes the first config file and the JSON flag', () => {
    expect(validateArgs({ _: [], config: ['a.ts', 'b.ts'], json: true })).toEqual({ configFile: 'a.ts', json: true });
  });

  it('rejects an empty config file', () => {
    expect(() => validateArgs({ _: [], config: '' })).toThrow();
  });
});
