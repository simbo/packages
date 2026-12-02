import { describe, expect, it } from 'vitest';

import { validateArgs } from './args-schema.js';

describe('validateArgs()', () => {
  it('applies the defaults', () => {
    expect(validateArgs({ _: [] })).toEqual({ json: false });
  });

  it('takes the JSON flag', () => {
    expect(validateArgs({ _: [], json: true })).toEqual({ json: true });
  });

  it('rejects a JSON flag that is not a boolean', () => {
    expect(() => validateArgs({ _: [], json: 'yes' })).toThrow();
  });
});
