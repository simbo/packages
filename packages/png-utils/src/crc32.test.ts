import { describe, expect, it } from 'vitest';

import { ascii } from '../tests/fixtures.js';

import { crc32 } from './crc32.js';

describe('crc32()', () => {
  it('computes the standard check value', () => {
    expect(crc32(ascii('123456789'))).toBe(0xcb_f4_39_26);
  });

  it('computes the CRC of an IEND chunk', () => {
    expect(crc32(ascii('IEND'))).toBe(0xae_42_60_82);
  });

  it('returns 0 for no bytes', () => {
    expect(crc32(new Uint8Array(0))).toBe(0);
  });
});
