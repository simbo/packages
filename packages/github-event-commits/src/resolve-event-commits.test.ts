import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { cloneGitFixture, createGitFixture, type GitFixture } from '@simbo/git-fixture';
import { GitRepositoryError } from '@simbo/git-repository';
import type { EventRange } from '@simbo/github-actions-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { EventCommitsError } from './event-commits-error.js';
import { resolveEventCommits } from './resolve-event-commits.js';

/**
 * A full SHA that is not in any repository of the tests.
 */
const UNKNOWN = 'f'.repeat(40);

/**
 * Creates the range of a push.
 *
 * @param base - The previous commit, `undefined` for a new ref.
 * @param head - The new commit.
 * @param ref - The pushed ref.
 * @returns The range.
 */
function push(base: string | undefined, head: string, ref = 'refs/heads/login'): EventRange {
  return { event: 'push', base, head, ref };
}

/**
 * Integration tests running against temporary Git repositories and their
 * clones. The neutral configuration of the fixture is set for the process, so
 * that results do not depend on the host.
 *
 * The origin has `main` with `first`, `feature/login` with `second` on top of
 * it, and `login` with `third` on top of `second`.
 */
describe('resolveEventCommits', () => {
  let origin: GitFixture;
  let first: string;
  let second: string;
  let third: string;

  beforeEach(async () => {
    origin = await createGitFixture({ files: { 'README.md': '# Test\n' } });
    for (const [name, value] of Object.entries(origin.env)) {
      vi.stubEnv(name, value);
    }
    first = await origin.git(['rev-parse', 'HEAD']);
    await origin.git(['switch', '--quiet', '--create', 'feature/login']);
    second = await origin.commit('second', { 'second.txt': 'second\n' });
    await origin.git(['switch', '--quiet', '--create', 'login']);
    third = await origin.commit('third', { 'third.txt': 'third\n' });
    await origin.git(['switch', '--quiet', 'main']);
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await origin.cleanup();
  });

  /**
   * Lists the commits that the revision arguments select in a repository.
   *
   * @param repo - The repository.
   * @param revisionArguments - The revision arguments.
   * @returns The SHAs, newest first.
   */
  async function revList(repo: GitFixture, revisionArguments: string[]): Promise<string[]> {
    return (await repo.git(['rev-list', ...revisionArguments])).split('\n').filter(Boolean);
  }

  describe('with a base in the repository', () => {
    it('selects the commits of a pull request from its base to its head', async () => {
      await using clone = await cloneGitFixture(`file://${origin.dir}`);
      const range: EventRange = { event: 'pull_request', base: first, head: third, ref: undefined };

      const commits = await resolveEventCommits(range, { cwd: clone.dir });

      expect(commits).toEqual({
        kind: 'range',
        reason: undefined,
        range,
        selection: { include: [third], exclude: [first] },
        revisionArguments: ['--end-of-options', third, `^${first}`],
        count: 2,
        shallow: false,
      });
      await expect(revList(clone, commits.revisionArguments)).resolves.toEqual([third, second]);
    });

    it('selects the commits of a merge group and of a push', async () => {
      await using clone = await cloneGitFixture(`file://${origin.dir}`);

      await expect(
        resolveEventCommits({ event: 'merge_group', base: second, head: third, ref: undefined }, { cwd: clone.dir }),
      ).resolves.toMatchObject({ kind: 'range', count: 1 });
      await expect(resolveEventCommits(push(first, third), { cwd: clone.dir })).resolves.toMatchObject({
        kind: 'range',
        count: 2,
      });
    });

    it('selects the commits in a shallow clone that contains the range', async () => {
      await using clone = await cloneGitFixture(`file://${origin.dir}`, {
        args: ['--depth', '2', '--branch', 'login'],
      });

      await expect(resolveEventCommits(push(second, third), { cwd: clone.dir })).resolves.toMatchObject({
        kind: 'range',
        count: 1,
      });
    });

    it('resolves the SHAs of the range to full SHAs', async () => {
      await using clone = await cloneGitFixture(`file://${origin.dir}`);
      const range = push(first.slice(0, 12), third.slice(0, 12));

      await expect(resolveEventCommits(range, { cwd: clone.dir })).resolves.toMatchObject({
        selection: { include: [third], exclude: [first] },
      });
    });
  });

  describe('without a base', () => {
    it('selects the commits of a new branch that no other remote branch contains', async () => {
      await using clone = await cloneGitFixture(`file://${origin.dir}`);

      const commits = await resolveEventCommits(push(undefined, third), { cwd: clone.dir });

      expect(commits).toMatchObject({
        kind: 'unseen',
        reason: 'new-ref',
        selection: { include: [third], excludeRemoteBranches: { except: ['login'] } },
        revisionArguments: [
          '--not',
          '--exclude=origin/HEAD',
          '--exclude=origin/login',
          '--remotes',
          '--not',
          '--end-of-options',
          third,
        ],
        count: 1,
      });
      // `origin/feature/login` still counts as other branch.
      await expect(revList(clone, commits.revisionArguments)).resolves.toEqual([third]);
    });

    it('excludes all remote branches for a new tag', async () => {
      await using clone = await cloneGitFixture(`file://${origin.dir}`);

      await expect(
        resolveEventCommits(push(undefined, third, 'refs/tags/v1.0.0'), { cwd: clone.dir }),
      ).resolves.toMatchObject({
        kind: 'unseen',
        reason: 'new-ref',
        selection: { include: [third], excludeRemoteBranches: true },
        revisionArguments: ['--not', '--remotes', '--not', '--end-of-options', third],
        count: 0,
      });
    });

    it('selects the commits of a branch on another remote', async () => {
      await using clone = await cloneGitFixture(`file://${origin.dir}`);
      await clone.git(['remote', 'add', 'upstream', `file://${origin.dir}`]);
      await clone.git(['fetch', '--quiet', 'upstream']);

      const commits = await resolveEventCommits(push(undefined, third), { cwd: clone.dir });

      expect(commits.revisionArguments).toEqual([
        '--not',
        '--exclude=origin/HEAD',
        '--exclude=upstream/HEAD',
        '--exclude=origin/login',
        '--exclude=upstream/login',
        '--remotes',
        '--not',
        '--end-of-options',
        third,
      ]);
      expect(commits.count).toBe(1);
    });

    it('selects the whole history without other remote branches', async () => {
      await using clone = await cloneGitFixture(`file://${origin.dir}`, {
        args: ['--single-branch', '--branch', 'login'],
      });

      const commits = await resolveEventCommits(push(undefined, third), { cwd: clone.dir });

      expect(commits).toMatchObject({
        kind: 'history',
        reason: 'new-ref',
        selection: { include: [third] },
        revisionArguments: ['--end-of-options', third],
        count: 3,
      });
    });

    it('marks the whole history of a shallow clone as shallow', async () => {
      await using clone = await cloneGitFixture(`file://${origin.dir}`, {
        args: ['--depth', '1', '--single-branch', '--branch', 'login'],
      });

      await expect(resolveEventCommits(push(undefined, third), { cwd: clone.dir })).resolves.toMatchObject({
        kind: 'history',
        count: 1,
        shallow: true,
      });
    });

    it('selects the whole history of a push without a ref and without remote branches', async () => {
      await using clone = await cloneGitFixture(`file://${origin.dir}`);
      await clone.git(['remote', 'remove', 'origin']);

      await expect(
        resolveEventCommits({ event: 'push', base: undefined, head: first, ref: undefined }, { cwd: clone.dir }),
      ).resolves.toMatchObject({ kind: 'history', count: 1 });
    });

    it('treats a base that a force push removed from a complete clone like a new branch', async () => {
      await using clone = await cloneGitFixture(`file://${origin.dir}`);

      await expect(resolveEventCommits(push(UNKNOWN, third), { cwd: clone.dir })).resolves.toMatchObject({
        kind: 'unseen',
        reason: 'force-push',
        count: 1,
      });
    });
  });

  describe('with missing commits', () => {
    it('rejects for a missing head', async () => {
      await using clone = await cloneGitFixture(`file://${origin.dir}`);

      const rejection = await resolveEventCommits(push(first, UNKNOWN), { cwd: clone.dir }).catch(
        (error: unknown) => error,
      );

      expect(rejection).toBeInstanceOf(EventCommitsError);
      expect(rejection).toMatchObject({
        name: 'EventCommitsError',
        reason: 'missing-head',
        sha: UNKNOWN,
        shallow: false,
        message: `The head commit ${UNKNOWN} of the push event is not in the repository.`,
      });
      expect((rejection as Error).cause).toMatchObject({ reason: 'unknown-ref' });
    });

    it('rejects for a missing base of a pull request in a complete clone', async () => {
      await using clone = await cloneGitFixture(`file://${origin.dir}`);
      const range: EventRange = { event: 'pull_request', base: UNKNOWN, head: third, ref: undefined };

      await expect(resolveEventCommits(range, { cwd: clone.dir })).rejects.toMatchObject({
        reason: 'missing-base',
        sha: UNKNOWN,
        shallow: false,
      });
    });

    it('rejects for a base missing from a shallow clone and hints at the history', async () => {
      await using clone = await cloneGitFixture(`file://${origin.dir}`, {
        args: ['--depth', '1', '--branch', 'login'],
      });

      const rejection = await resolveEventCommits(push(first, third), { cwd: clone.dir }).catch(
        (error: unknown) => error,
      );

      expect(rejection).toMatchObject({
        reason: 'missing-base',
        sha: first,
        shallow: true,
        message: `The base commit ${first} of the push event is not in the repository. The repository is a shallow clone; fetch the complete history, such as with "fetch-depth: 0".`,
      });
      expect((rejection as Error).cause).toMatchObject({ reason: 'missing-history' });
    });
  });

  describe('without a repository', () => {
    let dir: string;

    beforeEach(async () => {
      const tempDir = await mkdtemp(join(tmpdir(), 'github-event-commits-'));
      dir = await realpath(tempDir);
      vi.stubEnv('GIT_CEILING_DIRECTORIES', tmpdir());
    });

    afterEach(async () => {
      await rm(dir, { recursive: true, force: true });
    });

    it('rejects with the reason no-repository', async () => {
      const rejection = await resolveEventCommits(push(first, third), { cwd: dir }).catch((error: unknown) => error);

      expect(rejection).toBeInstanceOf(GitRepositoryError);
      expect(rejection).toMatchObject({ reason: 'no-repository' });
    });
  });
});
