import { describe, expect, it } from 'vitest';

import { MissingDependencyError } from './dependency-errors.js';

describe('MissingDependencyError', () => {
  it('tells to install an optional peer dependency alongside the library', () => {
    const error = new MissingDependencyError({ packageName: 'web-features', range: '^3', directory: '/lib' }, false);

    expect(error.message).toBe(
      'Cannot find web-features from /lib. Install web-features@^3 alongside @simbo/platform-check.',
    );
  });
});
