import { describe, expect, it } from 'vitest';

import { MissingDependencyError } from './dependency-errors.js';

describe('MissingDependencyError', () => {
  it('tells to install an optional peer dependency alongside the library', () => {
    const error = new MissingDependencyError({ packageName: 'web-features', range: '^3', directory: '/lib' }, false);

    expect(error.message).toBe(
      'Cannot find web-features from /lib. Install web-features@^3 alongside @simbo/platform-check.',
    );
    expect(error.purpose).toBeUndefined();
  });

  it('names and exposes what the check needs the package for', () => {
    const error = new MissingDependencyError(
      { packageName: 'web-features', range: '^3', directory: '/lib', purpose: 'browser targets' },
      false,
    );

    expect(error.message).toBe(
      'Cannot find web-features from /lib, which the check needs for browser targets. Install web-features@^3 alongside @simbo/platform-check.',
    );
    expect(error.purpose).toBe('browser targets');
  });
});
