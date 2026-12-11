import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { isFile } from './is-file.js';
import { isSymbolicLink } from './is-symbolic-link.js';

let root: string;

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'accessible-'));
  await writeFile(join(root, 'file.txt'), 'content');
  await mkdir(join(root, 'directory'));
  await writeFile(join(root, 'directory', 'file.txt'), 'content');
  await symlink('file.txt', join(root, 'file-link'));
  await symlink('directory', join(root, 'directory-link'));
  await symlink('missing.txt', join(root, 'broken-link'));
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

describe('isSymbolicLink', () => {
  it.each(['file-link', 'directory-link', 'broken-link'])('returns true for %s', async name => {
    expect(await isSymbolicLink(join(root, name))).toBe(true);
  });

  it.each(['file.txt', 'directory', 'missing.txt'])('returns false for %s', async name => {
    expect(await isSymbolicLink(join(root, name))).toBe(false);
  });

  it('follows links in parent directories and before a trailing slash', async () => {
    expect(await isSymbolicLink(join(root, 'directory-link', 'file.txt'))).toBe(false);
    expect(await isSymbolicLink(`${join(root, 'directory-link')}/`)).toBe(false);
  });

  it('tells a link to a file apart from the file that isFile() follows to', async () => {
    const link = join(root, 'file-link');
    expect(await isFile(link)).toBe(true);
    expect(await isSymbolicLink(link)).toBe(true);
  });
});
