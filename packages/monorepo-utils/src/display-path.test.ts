import { describe, expect, it } from 'vitest';

import { displayPath } from './display-path.js';

describe('displayPath()', () => {
  it('shows the root as a dot', () => {
    expect(displayPath('')).toBe('.');
  });

  it('keeps other paths', () => {
    expect(displayPath('packages/a')).toBe('packages/a');
  });
});
