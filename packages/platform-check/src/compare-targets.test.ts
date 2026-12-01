import { describe, expect, it } from 'vitest';

import { compareTargets } from './compare-targets.js';
import type { PlatformTargets } from './platform-check.types.js';

const EXPECTED: PlatformTargets = { libs: ['es2024.promise', 'es5'], target: 2024, resolveJsonModule: false };

describe('compareTargets()', () => {
  it('accepts matching settings', () => {
    expect(compareTargets('a', EXPECTED, EXPECTED, { reportBehind: true })).toEqual([]);
  });

  it('reports settings ahead of the environment', () => {
    const actual = { libs: ['es2024.promise', 'es2025.promise', 'es5'], target: 2025, resolveJsonModule: true };

    expect(compareTargets('a', EXPECTED, actual, { reportBehind: false })).toEqual([
      {
        check: 'lib',
        subject: 'a',
        change: 'lower',
        message: 'lib provides APIs that not all supported environments have: es2025.promise',
      },
      {
        check: 'target',
        subject: 'a',
        change: 'lower',
        message: 'target ES2025 is ahead of the supported syntax ES2024',
      },
      {
        check: 'resolve-json-module',
        subject: 'a',
        change: 'lower',
        message: 'resolveJsonModule is enabled, but not all supported environments support JSON modules',
      },
    ]);
  });

  it('reports settings behind the environment if requested', () => {
    const expected = { ...EXPECTED, resolveJsonModule: true };
    const actual = { libs: ['es5'], target: 2022, resolveJsonModule: false };

    expect(compareTargets('a', expected, actual, { reportBehind: false })).toEqual([]);
    expect(compareTargets('a', expected, actual, { reportBehind: true })).toEqual([
      {
        check: 'lib',
        subject: 'a',
        change: 'raise',
        message: 'lib can provide APIs that all supported environments have: es2024.promise',
      },
      { check: 'target', subject: 'a', change: 'raise', message: 'target ES2022 can be raised to ES2024' },
      {
        check: 'resolve-json-module',
        subject: 'a',
        change: 'raise',
        message: 'resolveJsonModule can be enabled, as all supported environments support JSON modules',
      },
    ]);
  });

  it('accepts allowed libs', () => {
    const actual = { ...EXPECTED, libs: ['es2024.promise', 'es2025.promise', 'es5'] };

    expect(compareTargets('a', EXPECTED, actual, { reportBehind: true, allowedLibs: ['es2025.promise'] })).toEqual([]);
  });
});
