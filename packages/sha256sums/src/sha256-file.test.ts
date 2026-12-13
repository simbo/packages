import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { sha256File } from './sha256-file.js';

let directory: string;

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), 'sha256-file-'));
});

afterEach(async () => {
  await rm(directory, { recursive: true, force: true });
});

describe('sha256File', () => {
  it('computes the checksum of an empty file', async () => {
    const path = join(directory, 'empty');
    await writeFile(path, '');

    expect(await sha256File(path)).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  });

  it('computes the checksum of a file larger than one read chunk', async () => {
    const content = Buffer.alloc(1024 * 1024, 'sha256sums');
    const path = join(directory, 'large');
    await writeFile(path, content);

    expect(await sha256File(path)).toBe('958a3cd435aac7580b1066637e76d444c77c8b772915470275be04a26db6db81');
  });

  it('rejects a missing file', async () => {
    await expect(sha256File(join(directory, 'missing'))).rejects.toThrow('ENOENT');
  });
});
