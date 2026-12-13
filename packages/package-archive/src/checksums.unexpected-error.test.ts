import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFixture, type Fixture } from '../tests/fixture.js';

import { readChecksums } from './checksums.js';

vi.mock(import('@simbo/sha256sums'), async importOriginal => ({
  ...(await importOriginal()),
  parseSha256Sums: () => {
    throw new TypeError('unexpected');
  },
}));

describe('readChecksums()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  it('passes on an error of the parser that is no format error', async () => {
    await fixture.write({ SHA256SUMS: `${'a'.repeat(64)}  a-1.0.0.tgz\n` });

    await expect(readChecksums(fixture.root)).rejects.toThrow(new TypeError('unexpected'));
  });
});
