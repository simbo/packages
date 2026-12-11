import { join } from 'node:path';
import { stripVTControlCharacters } from 'node:util';

import { createGitFixture } from '@simbo/git-fixture';
import { UserFacingError } from '@simbo/user-facing-error';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createReleaseFixture, type ReleaseFixture } from '../tests/fixture.js';

import type { CliRuntime } from './package-archive-cli.types.js';

vi.mock('node:console', () => ({
  log: vi.fn(),
}));

vi.mock('@simbo/clirk', () => ({
  clirk: vi.fn(),
}));

const { log } = vi.mocked(await import('node:console'));
const { clirk } = vi.mocked(await import('@simbo/clirk'));
const { packageArchiveCli } = await import('./package-archive-cli.js');

const TAG = '@scope/name/v1.2.3';
const ARCHIVE = 'scope-name-1.2.3.tgz';
const STABLE = { tag_name: TAG, draft: false, prerelease: false };

const output = (): string =>
  log.mock.calls.map(parts => parts.map(part => stripVTControlCharacters(String(part))).join(' ')).join('\n');

const setArgs = (positional: string[], options: Record<string, unknown> = {}): void => {
  clirk.mockResolvedValue({ args: { _: positional, ...options } } as unknown as Awaited<ReturnType<typeof clirk>>);
};

/**
 * Calls the CLI and returns what it rejects with.
 *
 * @param runtime - The runtime.
 * @returns The rejection reason.
 */
async function failure(runtime: Partial<CliRuntime>): Promise<unknown> {
  try {
    await packageArchiveCli(runtime);
  } catch (error) {
    return error;
  }
  throw new Error('Expected the CLI to fail.');
}

describe('packageArchiveCli()', () => {
  let fixture: ReleaseFixture;
  let releaseDir: string;
  let release: Record<string, unknown>;
  let run: ReturnType<typeof vi.fn<CliRuntime['run']>>;
  let runInteractive: ReturnType<typeof vi.fn<CliRuntime['runInteractive']>>;
  let confirm: ReturnType<typeof vi.fn<CliRuntime['confirm']>>;
  let runtime: Partial<CliRuntime>;

  beforeEach(async () => {
    fixture = await createReleaseFixture();
    releaseDir = await fixture.release({ name: '@scope/name', version: '1.2.3' });
    release = STABLE;
    log.mockReset();
    run = vi.fn<CliRuntime['run']>(async (_, args) => {
      if (args[0] === 'api') return JSON.stringify(release);
      const patterns = args.filter((_arg, index) => args[index - 1] === '--pattern');
      await fixture.download(releaseDir, patterns, args.at(-1) ?? '');
      return '';
    });
    runInteractive = vi.fn<CliRuntime['runInteractive']>(async () => {});
    confirm = vi.fn<CliRuntime['confirm']>(async () => true);
    runtime = {
      workingDir: fixture.root,
      run,
      runInteractive,
      confirm,
      isInteractive: true,
      createDirectory: fixture.createDirectory,
    };
    setArgs(['check', TAG], { repo: 'owner/repo' });
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  describe('check', () => {
    it('downloads and verifies the archive', async () => {
      await expect(packageArchiveCli(runtime)).resolves.toBe(0);

      const directory = join(fixture.root, 'download-1');
      expect(run.mock.calls).toEqual([
        [
          'gh',
          ['api', '--hostname', 'github.com', 'repos/owner/repo/releases/tags/%40scope%2Fname%2Fv1.2.3'],
          fixture.root,
        ],
        [
          'gh',
          [
            'release',
            'download',
            TAG,
            '--repo',
            'github.com/owner/repo',
            '--pattern',
            ARCHIVE,
            '--pattern',
            'SHA256SUMS',
            '--dir',
            directory,
          ],
          fixture.root,
        ],
      ]);
      expect(runInteractive).not.toHaveBeenCalled();
      expect(output()).toContain(`✔ Verified @scope/name@1.2.3`);
      expect(output()).toContain(join(directory, ARCHIVE));
      expect(output()).toContain('Nothing published.');
    });

    it('uses the parsed tag for a tag ref', async () => {
      setArgs(['check', `refs/tags/${TAG}`], { repo: 'owner/repo' });

      await expect(packageArchiveCli(runtime)).resolves.toBe(0);

      expect(run.mock.calls.map(([, args]) => args.slice(0, 4))).toEqual([
        ['api', '--hostname', 'github.com', 'repos/owner/repo/releases/tags/%40scope%2Fname%2Fv1.2.3'],
        ['release', 'download', TAG, '--repo'],
      ]);
    });

    it('works without an interactive terminal', async () => {
      await expect(packageArchiveCli({ ...runtime, isInteractive: false })).resolves.toBe(0);
    });

    it('uses the repository of the origin remote', async () => {
      await using git = await createGitFixture();
      await git.git(['remote', 'add', 'origin', 'git@github.example.com:owner/origin.git']);
      setArgs(['check', TAG]);

      await packageArchiveCli({ ...runtime, workingDir: git.dir });

      expect(run.mock.calls[0]?.[1]).toEqual([
        'api',
        '--hostname',
        'github.example.com',
        'repos/owner/origin/releases/tags/%40scope%2Fname%2Fv1.2.3',
      ]);
      expect(run.mock.calls[1]?.[1]).toContain('github.example.com/owner/origin');
    });

    it('rejects a missing origin remote with a hint', async () => {
      await using git = await createGitFixture();
      setArgs(['check', TAG]);

      const error = await failure({ ...runtime, workingDir: git.dir });

      expect(error).toBeInstanceOf(UserFacingError);
      expect(error).toMatchObject({
        message: 'The Git remote "origin" does not exist.',
        hint: 'Pass the repository with --repo [HOST/]OWNER/NAME.',
      });
      expect(run).not.toHaveBeenCalled();
    });

    it('rejects an invalid repository option', async () => {
      setArgs(['check', TAG], { repo: 'name' });

      const error = await failure(runtime);

      expect(error).toBeInstanceOf(UserFacingError);
      expect(error).toMatchObject({
        message: 'Invalid repository "name" (expected [HOST/]OWNER/NAME, such as "owner/name").',
      });
    });

    it('takes another tag template', async () => {
      releaseDir = await fixture.release({ name: 'name', version: '2.0.0' });
      release = { ...STABLE, tag_name: 'name@2.0.0' };
      setArgs(['check', 'name@2.0.0'], { repo: 'owner/repo', 'tag-format': '{name}@{version}' });

      await expect(packageArchiveCli(runtime)).resolves.toBe(0);
      expect(run.mock.calls[1]?.[1]).toContain('name-2.0.0.tgz');
    });
  });

  describe('failures', () => {
    it.each([
      [['check', 'main'], {}, '"main" does not match the format "{name}/v{version}"'],
      [['check', 'v1.2.3'], { 'tag-format': 'v{version}' }, 'has no {name}'],
      [['check', 'v1.2.3'], { 'tag-format': '{name' }, 'has a "{" without "}"'],
      [['check', '@scope/name/v1.2.3-rc.1'], {}, 'prerelease'],
      [['check', TAG], { repo: 'invalid' }, 'Invalid repository "invalid"'],
    ])('rejects %j with %j before downloading', async (positional, options, message) => {
      setArgs(positional, { repo: 'owner/repo', ...options });

      const error = await failure(runtime);

      expect(error).toBeInstanceOf(UserFacingError);
      expect((error as Error).message).toContain(message);
      expect(run).not.toHaveBeenCalled();
    });

    it.each([
      ['a draft', { ...STABLE, draft: true }],
      ['a prerelease', { ...STABLE, prerelease: true }],
      ['another tag', { ...STABLE, tag_name: 'other' }],
      ['no object', []],
    ])('rejects %s', async (_, response) => {
      release = response as Record<string, unknown>;

      const error = await failure(runtime);

      expect(error).toBeInstanceOf(UserFacingError);
      expect((error as Error).message).toBe(`${TAG} is no published stable GitHub release of owner/repo.`);
    });

    it('rejects a response that is no JSON', async () => {
      run.mockResolvedValueOnce('not json');

      await expect(failure(runtime)).resolves.toBeInstanceOf(UserFacingError);
    });

    it('rejects a failing GitHub CLI with a hint', async () => {
      run.mockRejectedValueOnce(new Error('gh: not logged in'));

      const error = await failure(runtime);

      expect(error).toBeInstanceOf(UserFacingError);
      expect(error).toMatchObject({ hint: 'Check that the GitHub CLI is installed and logged in.' });
      expect((error as Error).message).toContain('gh: not logged in');
    });

    it('rejects a tampered archive', async () => {
      await fixture.tamper(releaseDir, ARCHIVE);

      const error = await failure(runtime);

      expect(error).toBeInstanceOf(UserFacingError);
      expect((error as Error).message).toMatch(/^Checksum mismatch/u);
    });

    it('rejects an archive of another package', async () => {
      releaseDir = await fixture.release({ name: '@scope/name', version: '1.2.4' }, ARCHIVE);

      const error = await failure(runtime);

      expect(error).toBeInstanceOf(UserFacingError);
      expect((error as Error).message).toBe(
        'Identity mismatch: the archive has the version "1.2.4", expected "1.2.3".',
      );
    });

    it('passes other errors on', async () => {
      const unexpected = new Error('disk full');
      const error = await failure({
        ...runtime,
        createDirectory: async () => {
          throw unexpected;
        },
      });

      expect(error).toBe(unexpected);
    });
  });

  describe('publish', () => {
    beforeEach(() => {
      setArgs(['publish', TAG], { repo: 'owner/repo' });
    });

    it('runs a dry run, asks, and publishes the verified archive', async () => {
      await expect(packageArchiveCli(runtime)).resolves.toBe(0);

      const archive = join(fixture.root, 'download-1', ARCHIVE);
      const args = ['publish', archive, '--access', 'public', '--no-git-checks'];
      expect(runInteractive.mock.calls).toEqual([
        ['pnpm', [...args, '--dry-run'], fixture.root],
        ['pnpm', args, fixture.root],
      ]);
      expect(confirm).toHaveBeenCalledWith('Publish @scope/name@1.2.3 to the registry shown above for real? [y/N] ');
      expect(output()).toContain('✔ Published @scope/name@1.2.3 to the registry shown above.');
    });

    it('announces the dry run as a preview and ends it before asking', async () => {
      const events: string[] = [];
      log.mockImplementation((...parts: unknown[]) => {
        events.push(`log: ${stripVTControlCharacters(String(parts[0]))}`);
      });
      runInteractive.mockImplementation(async (_, args) => {
        events.push(args.includes('--dry-run') ? 'dry run' : 'publish');
      });
      confirm.mockImplementation(async () => {
        events.push('confirm');
        return true;
      });

      await packageArchiveCli(runtime);

      const dryRun = events.indexOf('dry run');
      expect(events[dryRun - 1]).toBe(
        'log: 🔍 Previewing the publish with pnpm publish --dry-run (nothing is published yet):',
      );
      expect(events.slice(dryRun + 1, dryRun + 4)).toEqual([
        'log: Preview done; nothing has been published yet.',
        'confirm',
        'publish',
      ]);
    });

    it('leaves the access to the publishConfig of the archive', async () => {
      releaseDir = await fixture.release({
        name: '@scope/name',
        version: '1.2.3',
        publishConfig: { access: 'restricted' },
      });

      await expect(packageArchiveCli(runtime)).resolves.toBe(0);

      for (const [, args] of runInteractive.mock.calls) {
        expect(args).not.toContain('--access');
      }
    });

    it('passes the registry on', async () => {
      setArgs(['publish', TAG], { repo: 'owner/repo', registry: 'https://registry.example.com/' });

      await packageArchiveCli(runtime);

      for (const [, args] of runInteractive.mock.calls) {
        expect(args).toEqual(expect.arrayContaining(['--registry', 'https://registry.example.com/']));
      }
      expect(confirm).toHaveBeenCalledWith(
        'Publish @scope/name@1.2.3 to https://registry.example.com/ for real? [y/N] ',
      );
      expect(output()).toContain('✔ Published @scope/name@1.2.3 to https://registry.example.com/.');
    });

    it('shows the registry without credentials', async () => {
      const registry = 'https://user:secret@registry.example.com/';
      setArgs(['publish', TAG], { repo: 'owner/repo', registry });

      await packageArchiveCli(runtime);

      for (const [, args] of runInteractive.mock.calls) {
        expect(args).toEqual(expect.arrayContaining(['--registry', registry]));
      }
      expect(confirm).toHaveBeenCalledWith(
        'Publish @scope/name@1.2.3 to https://registry.example.com/ for real? [y/N] ',
      );
      expect(output()).toContain('✔ Published @scope/name@1.2.3 to https://registry.example.com/.');
      expect(output()).not.toContain('secret');
    });

    it('publishes nothing if the user declines', async () => {
      confirm.mockResolvedValueOnce(false);

      await expect(packageArchiveCli(runtime)).resolves.toBe(0);

      expect(confirm).toHaveBeenCalledWith('Publish @scope/name@1.2.3 to the registry shown above for real? [y/N] ');
      expect(runInteractive.mock.calls.map(([, args]) => args.includes('--dry-run'))).toEqual([true]);
      expect(output()).not.toContain('Published');
      expect(output()).toContain(
        `Cancelled. Nothing published; the archive stays in ${join(fixture.root, 'download-1')}.`,
      );
    });

    it('does not publish a private package', async () => {
      releaseDir = await fixture.release({ name: '@scope/name', version: '1.2.3', private: true });

      await expect(packageArchiveCli(runtime)).resolves.toBe(0);

      expect(runInteractive).not.toHaveBeenCalled();
      expect(confirm).not.toHaveBeenCalled();
      expect(output()).toContain('The package is private and is not published.');
    });

    it('needs an interactive terminal', async () => {
      const error = await failure({ ...runtime, isInteractive: false });

      expect(error).toBeInstanceOf(UserFacingError);
      expect(error).toMatchObject({ hint: 'Use "check" to verify without publishing.' });
      expect(run).not.toHaveBeenCalled();
    });

    it.each([
      [0, 'The dry run of pnpm publish failed'],
      [1, 'pnpm publish failed'],
    ])('reports a failure of call %i', async (failingCall, message) => {
      let calls = 0;
      runInteractive.mockImplementation(async () => {
        if (calls++ === failingCall) throw new Error('E401');
      });

      const error = await failure(runtime);

      expect(error).toBeInstanceOf(UserFacingError);
      expect((error as Error).message).toBe(`${message} (E401)`);
    });
  });
});
