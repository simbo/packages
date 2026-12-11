import { describe, expect, it } from 'vitest';

import { GitRefNameError } from './git-ref-name-error.js';
import { assertRefName, isValidRefName } from './ref-name.js';

describe('isValidRefName()', () => {
  it('checks a ref name', () => {
    expect(isValidRefName('refs/tags/v1.2.3')).toBe(true);
    expect(isValidRefName('refs/tags/v1..2')).toBe(false);
  });

  it('passes the options on', () => {
    expect(isValidRefName('HEAD')).toBe(false);
    expect(isValidRefName('HEAD', { allowOneLevel: true })).toBe(true);
    expect(isValidRefName('HEAD', { branch: true })).toBe(false);
    expect(isValidRefName('v1.2.3', { tag: true })).toBe(true);
    expect(isValidRefName('-v1', { tag: true })).toBe(false);
  });
});

describe('assertRefName()', () => {
  it('accepts a valid ref name', () => {
    expect(() => {
      assertRefName('main', { branch: true });
    }).not.toThrow();
  });

  it('throws a GitRefNameError with the reason', () => {
    expect(() => {
      assertRefName('refs/tags/v1/');
    }).toThrow(GitRefNameError);
    expect(() => {
      assertRefName('refs/tags/v1/');
    }).toThrow(
      expect.objectContaining({
        name: 'GitRefNameError',
        refName: 'refs/tags/v1/',
        reason: 'trailing-slash',
        message: 'Invalid Git ref name "refs/tags/v1/": it ends with "/".',
      }),
    );
  });
});
