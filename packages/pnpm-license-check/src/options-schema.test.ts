import { describe, expect, it } from 'vitest';

import { validateOptions } from './options-schema.js';

describe('validateOptions()', () => {
  it('applies the defaults', () => {
    expect(validateOptions({ allow: ['MIT'] })).toEqual({ allow: ['MIT'], exceptions: [] });
  });

  it('accepts identifiers with exceptions and license references', () => {
    const allow = ['Apache-2.0', 'GPL-2.0-only WITH Classpath-exception-2.0', 'LicenseRef-Custom'];

    expect(validateOptions({ allow }).allow).toEqual(allow);
  });

  it('requires at least one allowed license', () => {
    expect(() => validateOptions({ allow: [] })).toThrow('Expected at least one allowed license');
  });

  it.each(['(MIT OR CC0-1.0)', 'MIT AND ISC', 'mit', 'UNLICENSED', ''])('rejects the allowed license "%s"', license => {
    expect(() => validateOptions({ allow: [license] })).toThrow();
  });

  it('accepts exceptions with a semver range', () => {
    const exception = { name: 'a', range: '^1.2.0 || 2.x', reason: 'Approved.' };

    expect(validateOptions({ allow: ['MIT'], exceptions: [exception] }).exceptions).toEqual([exception]);
  });

  it('rejects exceptions without a valid range or a reason', () => {
    expect(() =>
      validateOptions({ allow: ['MIT'], exceptions: [{ name: 'a', range: 'latest', reason: 'r' }] }),
    ).toThrow('Expected a semver range, received "latest"');
    expect(() => validateOptions({ allow: ['MIT'], exceptions: [{ name: 'a', range: '*', reason: '' }] })).toThrow();
    expect(() => validateOptions({ allow: ['MIT'], exceptions: [{ name: 'a', reason: 'r' }] })).toThrow();
  });

  it('rejects unknown options', () => {
    expect(() => validateOptions({ allow: ['MIT'], dev: true })).toThrow();
  });
});
