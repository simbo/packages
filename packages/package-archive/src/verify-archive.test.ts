import { appendFile, mkdir, rename, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { execFile } from '@simbo/exec-file';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createFixture, rejection, type Fixture } from '../tests/fixture.js';

import { writeChecksums } from './checksums.js';
import {
  ArchiveReadError,
  ChecksumMismatchError,
  ChecksumsFormatError,
  IdentityMismatchError,
  PackageArchiveError,
  WorkspaceRangeError,
} from './package-archive-error.js';
import { verifyArchive } from './verify-archive.js';

const DIGEST = 'a'.repeat(64);

describe('verifyArchive()', () => {
  let fixture: Fixture;
  let dir: string;

  beforeEach(async () => {
    fixture = await createFixture();
    dir = join(fixture.root, 'release');
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  it('verifies a scoped package packed with pnpm pack', async () => {
    const file = await fixture.pack(
      { name: '@scope/name', version: '1.2.3', dependencies: { other: '^1.0.0' } },
      'release',
    );
    const digest = await writeChecksums(dir, file);

    const result = await verifyArchive(dir, { name: '@scope/name', version: '1.2.3', archive: file });

    expect(file).toBe('scope-name-1.2.3.tgz');
    expect(result).toEqual({
      archive: join(dir, file),
      digest,
      manifest: expect.objectContaining({ name: '@scope/name', version: '1.2.3' }) as unknown,
      private: false,
    });
  });

  it('verifies a version with build metadata, which pnpm pack drops', async () => {
    const file = await fixture.pack({ name: 'name', version: '1.2.3+sha.5' }, 'release');
    await writeChecksums(dir, file);

    await expect(verifyArchive(dir, { name: 'name', version: '1.2.3+sha.5', archive: file })).resolves.toMatchObject({
      archive: join(dir, 'name-1.2.3.tgz'),
      manifest: expect.objectContaining({ version: '1.2.3' }) as unknown,
    });
  });

  it('verifies an unscoped private package', async () => {
    const file = await fixture.pack({ name: 'name', version: '0.1.0', private: true }, 'release');
    await writeChecksums(dir, file);

    await expect(verifyArchive(dir, { name: 'name', version: '0.1.0' })).resolves.toMatchObject({
      archive: join(dir, 'name-0.1.0.tgz'),
      private: true,
    });
  });

  describe('SHA256SUMS', () => {
    it.each([
      ['a missing directory', async (): Promise<void> => {}],
      [
        'a missing file',
        async (): Promise<void> => {
          await mkdir(dir);
        },
      ],
    ])('rejects %s', async (_, prepare) => {
      await prepare();
      const error: unknown = await rejection(verifyArchive(dir, { name: 'name', version: '1.0.0' }));

      expect(error).toBeInstanceOf(ChecksumsFormatError);
      expect(error).toMatchObject({
        message: `Cannot read ${join(dir, 'SHA256SUMS')}.`,
        path: join(dir, 'SHA256SUMS'),
        cause: { code: 'ENOENT' },
      });
    });

    it('rejects a directory that is a symbolic link to a valid release', async () => {
      const file = await fixture.pack({ name: 'name', version: '1.0.0' }, 'outside');
      await writeChecksums(join(fixture.root, 'outside'), file);
      await symlink(join(fixture.root, 'outside'), dir);

      const error: unknown = await rejection(verifyArchive(dir, { name: 'name', version: '1.0.0' }));

      expect(error).toBeInstanceOf(ChecksumsFormatError);
      expect(error).toMatchObject({
        message: `${dir} is a symbolic link; expected a directory.`,
        path: join(dir, 'SHA256SUMS'),
      });
    });

    it.each([
      ['a directory', async (path: string): Promise<void> => mkdir(path)],
      [
        'a FIFO',
        async (path: string): Promise<void> => {
          await execFile('mkfifo', [path]);
        },
      ],
    ])('rejects %s', async (type, create) => {
      await mkdir(dir);
      await create(join(dir, 'SHA256SUMS'));

      const error: unknown = await rejection(verifyArchive(dir, { name: 'name', version: '1.0.0' }));

      expect(error).toBeInstanceOf(ChecksumsFormatError);
      expect(error).toMatchObject({
        message: `${join(dir, 'SHA256SUMS')} is ${type}; expected a regular file.`,
      });
    });

    it('rejects a symbolic link to a valid file elsewhere', async () => {
      const file = await fixture.pack({ name: 'name', version: '1.0.0' }, 'release');
      await writeChecksums(dir, file);
      await rename(join(dir, 'SHA256SUMS'), join(fixture.root, 'SHA256SUMS'));
      await symlink(join(fixture.root, 'SHA256SUMS'), join(dir, 'SHA256SUMS'));

      const error: unknown = await rejection(verifyArchive(dir, { name: 'name', version: '1.0.0' }));

      expect(error).toBeInstanceOf(ChecksumsFormatError);
      expect(error).toMatchObject({
        message: `${join(dir, 'SHA256SUMS')} is a symbolic link; expected a regular file.`,
        path: join(dir, 'SHA256SUMS'),
      });
    });

    it.each([
      [
        'two lines',
        `${DIGEST}  a-1.0.0.tgz\n${DIGEST}  b-1.0.0.tgz\n`,
        'expected exactly one archive, found 2 entries.',
      ],
      ['an empty file', '', 'expected exactly one archive, found 0 entries.'],
      ['a short digest', `${'a'.repeat(63)}  a-1.0.0.tgz\n`, 'Invalid line 1'],
      ['one space', `${DIGEST} a-1.0.0.tgz\n`, 'Invalid line 1'],
      ['a path', `${DIGEST}  ../a-1.0.0.tgz\n`, 'got "../a-1.0.0.tgz".'],
      ['a name with a space', `${DIGEST}  a 1.0.0.tgz\n`, 'got "a 1.0.0.tgz".'],
      ['another extension', `${DIGEST}  a-1.0.0.tar\n`, 'got "a-1.0.0.tar".'],
      ['the same file twice', `${DIGEST}  a-1.0.0.tgz\n${DIGEST}  a-1.0.0.tgz\n`, 'Invalid line 2'],
    ])('rejects %s', async (_, content, reason) => {
      await fixture.write({ 'release/SHA256SUMS': content });
      const error: unknown = await rejection(verifyArchive(dir, { name: 'a', version: '1.0.0' }));

      expect(error).toBeInstanceOf(ChecksumsFormatError);
      expect((error as Error).message).toContain(reason);
    });

    it('names the archive name that is not allowed', async () => {
      await fixture.write({ 'release/SHA256SUMS': `${DIGEST}  dir/a-1.0.0.tgz\n` });

      await expect(verifyArchive(dir, { name: 'a', version: '1.0.0' })).rejects.toThrow(
        `Invalid ${join(dir, 'SHA256SUMS')}: expected an archive name without directory or whitespace, ending with .tgz, got "dir/a-1.0.0.tgz".`,
      );
    });

    it('names the malformed line and keeps the parse error as cause', async () => {
      await fixture.write({ 'release/SHA256SUMS': `\n${DIGEST} a-1.0.0.tgz\n` });
      const error: unknown = await rejection(verifyArchive(dir, { name: 'a', version: '1.0.0' }));

      expect(error).toBeInstanceOf(ChecksumsFormatError);
      expect(error).toMatchObject({
        message: `Invalid ${join(dir, 'SHA256SUMS')}: Invalid line 2: expected "<SHA-256>  <file>" or "<SHA-256> *<file>".`,
        cause: { name: 'Sha256SumsFormatError', line: 2 },
      });
    });

    it.each([
      ['an uppercase digest', (digest: string, file: string) => `${digest.toUpperCase()}  ${file}\n`],
      ['a binary marker', (digest: string, file: string) => `${digest} *${file}\n`],
      ['CRLF', (digest: string, file: string) => `${digest}  ${file}\r\n`],
    ])('accepts %s, as other sha256sum versions write it', async (_, line) => {
      const file = await fixture.pack({ name: 'name', version: '1.0.0' }, 'release');
      const digest = await writeChecksums(dir, file);
      await writeFile(join(dir, 'SHA256SUMS'), line(digest, file));

      await expect(verifyArchive(dir, { name: 'name', version: '1.0.0' })).resolves.toMatchObject({ digest });
    });

    it('accepts a line without final newline', async () => {
      const file = await fixture.pack({ name: 'name', version: '1.0.0' }, 'release');
      const digest = await writeChecksums(dir, file);
      await writeFile(join(dir, 'SHA256SUMS'), `${digest}  ${file}`);

      await expect(verifyArchive(dir, { name: 'name', version: '1.0.0' })).resolves.toMatchObject({ digest });
    });

    it('rejects another archive name than expected', async () => {
      const file = await fixture.pack({ name: 'name', version: '1.0.0' }, 'release');
      await writeChecksums(dir, file);

      const error: unknown = await rejection(
        verifyArchive(dir, {
          name: 'name',
          version: '1.0.0',
          archive: 'other-1.0.0.tgz',
        }),
      );

      expect(error).toBeInstanceOf(IdentityMismatchError);
      expect(error).toMatchObject({
        subject: 'archive',
        field: 'archive',
        expected: 'other-1.0.0.tgz',
        actual: 'name-1.0.0.tgz',
      });
    });

    it('rejects a wrong digest', async () => {
      const file = await fixture.pack({ name: 'name', version: '1.0.0' }, 'release');
      const digest = await writeChecksums(dir, file);
      await writeFile(join(dir, 'SHA256SUMS'), `${DIGEST}  ${file}\n`);

      const error: unknown = await rejection(verifyArchive(dir, { name: 'name', version: '1.0.0' }));

      expect(error).toBeInstanceOf(ChecksumMismatchError);
      expect(error).toMatchObject({ archive: join(dir, file), expected: DIGEST, actual: digest });
    });
  });

  it('rejects tampered bytes', async () => {
    const file = await fixture.pack({ name: 'name', version: '1.0.0' }, 'release');
    await writeChecksums(dir, file);
    await appendFile(join(dir, file), 'x');

    await expect(verifyArchive(dir, { name: 'name', version: '1.0.0' })).rejects.toThrow(ChecksumMismatchError);
  });

  it('rejects a missing archive', async () => {
    await fixture.write({ 'release/SHA256SUMS': `${DIGEST}  name-1.0.0.tgz\n` });

    const error: unknown = await rejection(verifyArchive(dir, { name: 'name', version: '1.0.0' }));

    expect(error).toBeInstanceOf(ArchiveReadError);
    expect(error).toMatchObject({
      message: `Cannot read the archive ${join(dir, 'name-1.0.0.tgz')}.`,
      archive: join(dir, 'name-1.0.0.tgz'),
      cause: { code: 'ENOENT' },
    });
  });

  it('rejects a symbolic link to a valid archive elsewhere', async () => {
    const file = await fixture.pack({ name: 'name', version: '1.0.0' }, 'outside');
    await mkdir(dir);
    await writeChecksums(join(fixture.root, 'outside'), file);
    await rename(join(fixture.root, 'outside', 'SHA256SUMS'), join(dir, 'SHA256SUMS'));
    await symlink(join(fixture.root, 'outside', file), join(dir, file));

    const error: unknown = await rejection(verifyArchive(dir, { name: 'name', version: '1.0.0' }));

    expect(error).toBeInstanceOf(ArchiveReadError);
    expect(error).toMatchObject({
      message: `${join(dir, file)} is a symbolic link; expected a regular file.`,
      archive: join(dir, file),
    });
  });

  it('rejects an archive that is a directory', async () => {
    await fixture.write({ 'release/SHA256SUMS': `${DIGEST}  name-1.0.0.tgz\n` });
    await mkdir(join(dir, 'name-1.0.0.tgz'));

    const error: unknown = await rejection(verifyArchive(dir, { name: 'name', version: '1.0.0' }));

    expect(error).toBeInstanceOf(ArchiveReadError);
    expect(error).toMatchObject({
      message: `${join(dir, 'name-1.0.0.tgz')} is a directory; expected a regular file.`,
      archive: join(dir, 'name-1.0.0.tgz'),
    });
  });

  it.each([
    [{ name: '@scope/other', version: '1.2.3' }, 'name', '@scope/other'],
    [{ name: '@scope/name', version: '1.2.4' }, 'version', '1.2.4'],
  ])('rejects an archive of %j', async (manifest, field, actual) => {
    const file = await fixture.pack(manifest, 'release');
    await writeChecksums(dir, file);

    const error: unknown = await rejection(verifyArchive(dir, { name: '@scope/name', version: '1.2.3' }));

    expect(error).toBeInstanceOf(IdentityMismatchError);
    expect(error).toMatchObject({ subject: 'archive', field, actual });
  });

  it.each(['dependencies', 'optionalDependencies', 'peerDependencies', 'devDependencies'])(
    'rejects a workspace range in %s',
    async field => {
      await fixture.tar(
        { name: 'name', version: '1.0.0', [field]: { dep: 'workspace:*' } },
        'release',
        'name-1.0.0.tgz',
      );
      await writeChecksums(dir, 'name-1.0.0.tgz');

      const error: unknown = await rejection(verifyArchive(dir, { name: 'name', version: '1.0.0' }));

      expect(error).toBeInstanceOf(WorkspaceRangeError);
      expect(error).toBeInstanceOf(PackageArchiveError);
      expect(error).toMatchObject({ field, dependency: 'dep', range: 'workspace:*' });
    },
  );

  it('ignores dependency fields that are no objects', async () => {
    await fixture.tar({ name: 'name', version: '1.0.0', dependencies: ['workspace:*'] }, 'release', 'name-1.0.0.tgz');
    await writeChecksums(dir, 'name-1.0.0.tgz');

    await expect(verifyArchive(dir, { name: 'name', version: '1.0.0' })).resolves.toMatchObject({ private: false });
  });

  it.each([
    ['invalid JSON', '{'],
    ['no object', ['name']],
  ])('rejects a manifest with %s', async (_, manifest) => {
    await fixture.tar(manifest, 'release', 'name-1.0.0.tgz');
    await writeChecksums(dir, 'name-1.0.0.tgz');

    await expect(verifyArchive(dir, { name: 'name', version: '1.0.0' })).rejects.toThrow(ArchiveReadError);
  });

  it('rejects an archive without package/package.json', async () => {
    await fixture.write({ 'release/name-1.0.0.tgz': 'no archive' });
    await writeChecksums(dir, 'name-1.0.0.tgz');

    const error: unknown = await rejection(verifyArchive(dir, { name: 'name', version: '1.0.0' }));

    expect(error).toBeInstanceOf(ArchiveReadError);
    expect((error as Error).message).toBe(`Cannot read package/package.json from ${join(dir, 'name-1.0.0.tgz')}.`);
  });
});
