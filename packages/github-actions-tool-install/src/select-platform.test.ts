import { describe, expect, it } from 'vitest';

import { selectPlatform } from './select-platform.js';
import { UnsupportedPlatformError } from './unsupported-platform-error.js';

const table = {
  linux_x64: { asset: 'tool_linux_amd64.tar.gz', sha256: 'a'.repeat(64) },
  darwin_arm64: { asset: 'tool_macOS_arm64.tar.gz', sha256: 'b'.repeat(64) },
};

describe('selectPlatform', () => {
  it('returns the key and the value for a runner', () => {
    expect(selectPlatform(table, 'linux', 'x64')).toEqual({ key: 'linux_x64', value: table.linux_x64 });
    expect(selectPlatform(table, 'darwin', 'arm64')).toEqual({ key: 'darwin_arm64', value: table.darwin_arm64 });
  });

  it('throws an error that lists the supported keys', () => {
    let error: unknown;
    try {
      selectPlatform(table, 'win32', 'x64');
    } catch (error_) {
      error = error_;
    }

    expect(error).toBeInstanceOf(UnsupportedPlatformError);
    expect(error).toMatchObject({
      name: 'UnsupportedPlatformError',
      key: 'win32_x64',
      supported: ['linux_x64', 'darwin_arm64'],
      message: 'Unsupported platform win32_x64 (supported: linux_x64, darwin_arm64).',
    });
  });

  it('names no supported keys for an empty table', () => {
    expect(() => selectPlatform({}, 'linux', 'x64')).toThrow('Unsupported platform linux_x64 (supported: none).');
  });

  it('ignores inherited properties', () => {
    expect(() => selectPlatform(table, '_', 'proto__')).toThrow(UnsupportedPlatformError);
  });
});
