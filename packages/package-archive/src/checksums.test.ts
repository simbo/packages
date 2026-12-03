import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createFixture, type Fixture } from '../tests/fixture.js';

import { writeChecksums } from './checksums.js';
import { ArchiveReadError } from './package-archive-error.js';

const execFileAsync = promisify(execFile);

describe('writeChecksums()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  it('writes SHA256SUMS in the format of sha256sum', async () => {
    await fixture.write({ 'name-1.0.0.tgz': 'content' });

    const digest = await writeChecksums(fixture.root, 'name-1.0.0.tgz');

    expect(digest).toBe('ed7002b439e9ac845f22357d822bac1444730fbdb6016d3ec9432297b9ec9f73');
    expect(await readFile(join(fixture.root, 'SHA256SUMS'), 'utf8')).toBe(`${digest}  name-1.0.0.tgz\n`);
  });

  it('writes a file that shasum verifies', async () => {
    const file = await fixture.pack({ name: '@scope/name', version: '1.0.0' }, '.');
    await writeChecksums(fixture.root, file);

    const { stdout } = await execFileAsync('shasum', ['-a', '256', '-c', 'SHA256SUMS'], { cwd: fixture.root });

    expect(stdout).toBe(`${file}: OK\n`);
  });

  it.each(['../name-1.0.0.tgz', 'dir/name-1.0.0.tgz', 'name-1.0.0.tar', 'name 1.0.0.tgz'])(
    'rejects the archive name %j',
    async archive => {
      await expect(writeChecksums(fixture.root, archive)).rejects.toThrow(TypeError);
    },
  );

  it('rejects a missing archive', async () => {
    await expect(writeChecksums(fixture.root, 'name-1.0.0.tgz')).rejects.toThrow(ArchiveReadError);
  });
});
