import { describe, expect, it } from 'vitest';

import { browserslist, engines } from '../tests/fixture.js';

import { getTarget } from './get-target.js';

describe('getTarget()', () => {
  it.each([
    [{ engines }, 'node'],
    [{ browserslist }, 'browser'],
    [{ engines, browserslist }, 'universal'],
    [{ browserslist: [] }, 'browser'],
    [{}, undefined],
    [{ engines: { npm: '>=10' } }, undefined],
    [{ engines: { node: 24 } }, undefined],
    [{ engines: 'node' }, undefined],
  ])('derives the target of %j', (manifest, target) => {
    expect(getTarget(manifest)).toBe(target);
  });
});
