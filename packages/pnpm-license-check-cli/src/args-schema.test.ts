import { describe, expect, it } from 'vitest';

import { validateArgs } from './args-schema.js';

describe('validateArgs()', () => {
  it('applies the defaults', () => {
    expect(validateArgs({ _: [] })).toEqual({ configFile: undefined, filters: undefined });
  });

  it('takes the first config file', () => {
    expect(validateArgs({ _: [], config: ['a.yml', 'b.yml'] })).toMatchObject({ configFile: 'a.yml' });
  });

  it('takes one or more filters', () => {
    expect(validateArgs({ _: [], filter: './packages/*' })).toMatchObject({ filters: ['./packages/*'] });
    expect(validateArgs({ _: [], filter: ['a', 'b'] })).toMatchObject({ filters: ['a', 'b'] });
  });

  it('rejects empty values', () => {
    expect(() => validateArgs({ _: [], config: '' })).toThrow();
    expect(() => validateArgs({ _: [], filter: '' })).toThrow();
  });
});
