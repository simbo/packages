import { describe, expect, it } from 'vitest';

import { isCommitSha, isZeroSha } from './commit-sha.js';

const SHA = '0123456789abcdef0123456789abcdef01234567';
const ZERO = '0'.repeat(40);

describe('isCommitSha', () => {
  it('accepts full lowercase SHAs, including the zero SHA', () => {
    expect(isCommitSha(SHA)).toBe(true);
    expect(isCommitSha(ZERO)).toBe(true);
  });

  it('rejects abbreviated, uppercase, padded, and non-hex SHAs', () => {
    expect(isCommitSha(SHA.slice(0, 7))).toBe(false);
    expect(isCommitSha(`${SHA}0`)).toBe(false);
    expect(isCommitSha(SHA.toUpperCase())).toBe(false);
    expect(isCommitSha(` ${SHA}`)).toBe(false);
    expect(isCommitSha(`${SHA}\n`)).toBe(false);
    expect(isCommitSha('g'.repeat(40))).toBe(false);
    expect(isCommitSha('0'.repeat(64))).toBe(false);
  });

  it('rejects other values than strings', () => {
    expect(isCommitSha(undefined)).toBe(false);
    expect(isCommitSha(null)).toBe(false);
    expect(isCommitSha(123)).toBe(false);
  });
});

describe('isZeroSha', () => {
  it('accepts only 40 zeros', () => {
    expect(isZeroSha(ZERO)).toBe(true);
    expect(isZeroSha('0'.repeat(39))).toBe(false);
    expect(isZeroSha(`${ZERO}0`)).toBe(false);
    expect(isZeroSha(SHA)).toBe(false);
    expect(isZeroSha(0)).toBe(false);
  });
});
