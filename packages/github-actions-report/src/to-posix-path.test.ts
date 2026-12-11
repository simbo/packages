import { describe, expect, it } from 'vitest';

import { toPosixPath } from './to-posix-path.js';

describe('toPosixPath', () => {
  it('converts the separators of Windows to forward slashes', () => {
    expect(toPosixPath(String.raw`packages\core\src\index.ts`, '\\')).toBe('packages/core/src/index.ts');
  });

  it('keeps forward slashes', () => {
    expect(toPosixPath('packages/core/src/index.ts', '/')).toBe('packages/core/src/index.ts');
  });

  it('uses the separator of the platform by default', () => {
    expect(toPosixPath('README.md')).toBe('README.md');
  });
});
