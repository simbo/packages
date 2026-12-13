import { describe, expect, it } from 'vitest';

import { ChecksumMismatchError } from './checksum-mismatch-error.js';

describe('ChecksumMismatchError', () => {
  it('names the file and both digests in lowercase', () => {
    const expected = 'a'.repeat(64);
    const actual = 'b'.repeat(64);
    const error = new ChecksumMismatchError({ file: 'app.zip', expected: expected.toUpperCase(), actual });

    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({
      name: 'ChecksumMismatchError',
      message: `Checksum mismatch for app.zip: expected ${expected}, got ${actual}.`,
      file: 'app.zip',
      expected,
      actual,
    });
  });
});
