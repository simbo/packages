import { execFile } from 'node:child_process';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { getPackageArchiveName } from './get-package-archive-name.js';

const execFileAsync = promisify(execFile);

describe('getPackageArchiveName()', () => {
  it('names the archive of a scoped package', () => {
    expect(getPackageArchiveName({ name: '@scope/name', version: '1.2.3' })).toBe('scope-name-1.2.3.tgz');
  });

  it('names the archive of an unscoped package', () => {
    expect(getPackageArchiveName({ name: 'name', version: '1.2.3' })).toBe('name-1.2.3.tgz');
  });

  it('keeps the prerelease and drops the build metadata of the version', () => {
    expect(getPackageArchiveName({ name: '@scope/name', version: '1.2.3-beta.1+sha.5' })).toBe(
      'scope-name-1.2.3-beta.1.tgz',
    );
  });

  it.each([
    [{ version: '1.2.3' }, '"name"'],
    [{ name: '', version: '1.2.3' }, '"name"'],
    [{ name: 'name' }, '"version"'],
    [{ name: 'name', version: '' }, '"version"'],
    [{ name: 1, version: '1.2.3' }, '"name"'],
  ])('rejects %j', (manifest, field) => {
    expect(() => getPackageArchiveName(manifest as never)).toThrow(TypeError);
    expect(() => getPackageArchiveName(manifest as never)).toThrow(field);
  });

  describe('with pnpm pack', () => {
    let dir: string;

    beforeEach(async () => {
      dir = await mkdtemp(join(tmpdir(), 'package-json-archive-'));
    });

    afterEach(async () => {
      await rm(dir, { recursive: true, force: true });
    });

    it.each(['1.2.3-rc.1', '1.2.3+sha.5', '1.2.3-rc.1+sha.5'])(
      'matches the file name of a real archive at %s',
      async version => {
        const manifest = { name: '@scope/name', version };
        await writeFile(join(dir, 'package.json'), JSON.stringify(manifest));
        await execFileAsync('pnpm', ['pack', '--pack-destination', join(dir, 'out')], { cwd: dir });

        expect(await readdir(join(dir, 'out'))).toEqual([getPackageArchiveName(manifest)]);
      },
    );
  });
});
