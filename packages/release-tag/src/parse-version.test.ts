import { describe, expect, it } from 'vitest';

import { parseVersion } from './parse-version.js';
import { ReleaseTagError } from './release-tag-error.js';

describe('parseVersion()', () => {
  it('parses a stable version', () => {
    expect(parseVersion('1.2.3')).toEqual({
      version: '1.2.3',
      major: 1,
      minor: 2,
      patch: 3,
      prerelease: undefined,
      build: undefined,
      isPrerelease: false,
    });
  });

  it('parses prerelease identifiers and build metadata', () => {
    expect(parseVersion('1.2.3-beta.1+sha.5')).toEqual({
      version: '1.2.3-beta.1+sha.5',
      major: 1,
      minor: 2,
      patch: 3,
      prerelease: 'beta.1',
      build: 'sha.5',
      isPrerelease: true,
    });
  });

  it.each(['1.0.0-0', '0.0.0', '1.0.0+001', '1.0.0-alpha-a.b-c', '1.0.0-0a.1'])('accepts %s', version => {
    expect(parseVersion(version).version).toBe(version);
  });

  it.each([
    '1.2',
    'v1.2.3',
    '01.2.3',
    '1.2.3-01',
    '1.2.3-',
    '1.2.3+',
    '1.2.3-beta..1',
    '1.2.3 ',
    '',
    '9007199254740992.0.0',
  ])('rejects %j', version => {
    const error = (() => {
      try {
        parseVersion(version);
      } catch (error_) {
        return error_;
      }
      return 'no error';
    })();

    expect(error).toBeInstanceOf(ReleaseTagError);
    expect(error).toMatchObject({ reason: 'invalid-version', part: 'version', value: version });
  });
});
