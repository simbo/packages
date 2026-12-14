import { ChecksumMismatchError as Sha256SumsChecksumMismatchError } from '@simbo/sha256sums';
import { describe, expect, it } from 'vitest';

import { ChecksumMismatchError } from './checksum-mismatch-error.js';

describe('ChecksumMismatchError', () => {
  it('keeps the URL as url and file and stores the checksums in lowercase', () => {
    const url = 'https://example.com/tool.tar.gz';
    const expected = 'a'.repeat(64);
    const actual = 'b'.repeat(64);
    const error = new ChecksumMismatchError({ url, expected: expected.toUpperCase(), actual: actual.toUpperCase() });

    expect(error).toBeInstanceOf(Sha256SumsChecksumMismatchError);
    expect(error).toMatchObject({
      name: 'ChecksumMismatchError',
      message: `Checksum mismatch for ${url}: expected ${expected}, got ${actual}.`,
      url,
      file: url,
      expected,
      actual,
    });
  });
});
