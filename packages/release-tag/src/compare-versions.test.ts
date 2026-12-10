import { describe, expect, it } from 'vitest';

import { compareVersions } from './compare-versions.js';
import { parseVersion } from './parse-version.js';
import { ReleaseTagError } from './release-tag-error.js';

describe('compareVersions()', () => {
  it.each([
    ['1.0.0', '2.0.0'],
    ['2.0.0', '2.1.0'],
    ['2.1.0', '2.1.1'],
    ['1.9.0', '1.10.0'],
    ['1.0.9', '1.0.10'],
    ['9.99.99', '10.0.0'],
  ])('compares major, minor and patch as numbers: %s < %s', (lower, higher) => {
    expect(compareVersions(lower, higher)).toBe(-1);
    expect(compareVersions(higher, lower)).toBe(1);
  });

  it('ranks a version without prerelease higher than one with prerelease', () => {
    expect(compareVersions('1.0.0-alpha', '1.0.0')).toBe(-1);
    expect(compareVersions('1.0.0', '1.0.0-alpha')).toBe(1);
  });

  it('compares major, minor and patch before the prerelease', () => {
    expect(compareVersions('1.0.1-alpha', '1.0.0')).toBe(1);
  });

  it('compares numeric identifiers as numbers', () => {
    expect(compareVersions('1.0.0-2', '1.0.0-11')).toBe(-1);
    expect(compareVersions('1.0.0-beta.11', '1.0.0-beta.2')).toBe(1);
  });

  it('compares numeric identifiers beyond the safe integer range like npm, not exactly', () => {
    expect(compareVersions('1.0.0-9007199254740993', '1.0.0-9007199254740992')).toBe(0);
  });

  it('ranks numeric identifiers lower than alphanumeric ones', () => {
    expect(compareVersions('1.0.0-1', '1.0.0-a')).toBe(-1);
    expect(compareVersions('1.0.0-alpha.1', '1.0.0-alpha.beta')).toBe(-1);
    expect(compareVersions('1.0.0-0a', '1.0.0-9')).toBe(1);
  });

  it('compares alphanumeric identifiers in ASCII order', () => {
    expect(compareVersions('1.0.0-alpha', '1.0.0-beta')).toBe(-1);
    expect(compareVersions('1.0.0-Beta', '1.0.0-alpha')).toBe(-1);
    expect(compareVersions('1.0.0-a-b', '1.0.0-a.b')).toBe(1);
  });

  it('ranks the shorter list lower if all its identifiers are equal', () => {
    expect(compareVersions('1.0.0-alpha', '1.0.0-alpha.1')).toBe(-1);
    expect(compareVersions('1.0.0-alpha.1.0', '1.0.0-alpha.1')).toBe(1);
  });

  it.each([
    ['1.2.3', '1.2.3'],
    ['1.2.3', '1.2.3+sha.5'],
    ['1.2.3+sha.5', '1.2.3+sha.6'],
    ['1.2.3-beta.1+a', '1.2.3-beta.1+b'],
  ])('ignores build metadata: %s = %s', (a, b) => {
    expect(compareVersions(a, b)).toBe(0);
    expect(compareVersions(b, a)).toBe(0);
  });

  it('follows the precedence example of the specification', () => {
    const versions = [
      '1.0.0-alpha',
      '1.0.0-alpha.1',
      '1.0.0-alpha.beta',
      '1.0.0-beta',
      '1.0.0-beta.2',
      '1.0.0-beta.11',
      '1.0.0-rc.1',
      '1.0.0',
    ];
    for (const [index, version] of versions.entries()) {
      for (const [otherIndex, other] of versions.entries()) {
        expect(compareVersions(version, other)).toBe(Math.sign(index - otherIndex));
      }
    }
    expect(versions.toReversed().toSorted(compareVersions)).toEqual(versions);
  });

  it('takes version parts without the other fields of parseVersion()', () => {
    expect(compareVersions({ major: 1, minor: 2, patch: 3, prerelease: 'rc.1' }, '1.2.3')).toBe(-1);
  });

  it('rejects version parts that form no valid version', () => {
    const parts = { major: 1, minor: 2, patch: 3, prerelease: 'beta..1' };

    expect(() => compareVersions(parts, '1.2.3')).toThrow(ReleaseTagError);
    expect(() => compareVersions(parts, '1.2.3')).toThrow(
      expect.objectContaining({ reason: 'invalid-version', value: '1.2.3-beta..1' }),
    );
  });

  it('takes the result of parseVersion()', () => {
    expect(compareVersions(parseVersion('1.2.3-rc.1'), '1.2.3')).toBe(-1);
    expect(compareVersions('1.2.3', parseVersion('1.2.3+sha.5'))).toBe(0);
    expect(compareVersions(parseVersion('2.0.0'), parseVersion('1.0.0'))).toBe(1);
  });

  it.each([
    ['v1.2.3', '1.2.3'],
    ['1.2.3', '1.2'],
  ])('throws on an invalid version: %s, %s', (a, b) => {
    expect(() => compareVersions(a, b)).toThrow(ReleaseTagError);
    expect(() => compareVersions(a, b)).toThrow(expect.objectContaining({ reason: 'invalid-version' }));
  });
});
