import { describe, expect, it } from 'vitest';

import { ascii, iccp, idat, png, text } from '../tests/fixtures.js';

import { colorProfile } from './color-profile.js';

describe('colorProfile()', () => {
  const srgb = { type: 'sRGB', data: Uint8Array.from([0]) };
  const pixels = idat(1);

  it('returns sRGB for an sRGB chunk', () => {
    expect(colorProfile(png([srgb, pixels]))).toBe('sRGB');
  });

  it('returns the name of an ICC profile', () => {
    const file = png([text('Title', 'A'), iccp('Display P3'), pixels]);
    expect(colorProfile(file)).toBe('Display P3');
  });

  it('reads the profile name as Latin-1', () => {
    const file = png([{ type: 'iCCP', data: Uint8Array.from([0x50, 0xe9, 0, 0]) }, pixels]);
    expect(colorProfile(file)).toBe('Pé');
  });

  it('returns the first of both', () => {
    const file = png([iccp('Adobe RGB'), srgb, pixels]);
    expect(colorProfile(file)).toBe('Adobe RGB');
  });

  it('returns undefined without a profile', () => {
    expect(colorProfile(png([pixels]))).toBeUndefined();
  });

  it('rejects an iCCP chunk without a profile name', () => {
    const empty = png([{ type: 'iCCP', data: Uint8Array.from([0, 0]) }, pixels]);
    const unterminated = png([{ type: 'iCCP', data: ascii('Name') }, pixels]);
    expect(() => colorProfile(empty)).toThrow('The iCCP chunk has no profile name');
    expect(() => colorProfile(unterminated)).toThrow('The iCCP chunk has no profile name');
  });
});
