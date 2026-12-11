import { chdir, cwd } from 'node:process';

import { createGitFixture, type GitFixture } from '@simbo/git-fixture';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getEventCommits } from './get-event-commits.js';

/**
 * Integration tests running against a temporary Git repository.
 */
describe('getEventCommits', () => {
  let repo: GitFixture;
  let first: string;
  let second: string;

  beforeEach(async () => {
    repo = await createGitFixture({ files: { 'README.md': '# Test\n' } });
    for (const [name, value] of Object.entries(repo.env)) {
      vi.stubEnv(name, value);
    }
    first = await repo.git(['rev-parse', 'HEAD']);
    second = await repo.commit('second', { 'second.txt': 'second\n' });
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await repo.cleanup();
  });

  it('resolves the commits of an event payload', async () => {
    const payload = { pull_request: { base: { sha: first }, head: { sha: second } } };

    await expect(getEventCommits('pull_request', payload, { cwd: repo.dir })).resolves.toMatchObject({
      kind: 'range',
      range: { event: 'pull_request', base: first, head: second },
      count: 1,
    });
  });

  it('resolves to undefined for events without a range', async () => {
    await expect(getEventCommits('workflow_dispatch', {}, { cwd: repo.dir })).resolves.toBeUndefined();
    await expect(
      getEventCommits('push', { before: first, after: '0'.repeat(40), ref: 'refs/heads/main' }, { cwd: repo.dir }),
    ).resolves.toBeUndefined();
  });

  it('uses the current directory by default', async () => {
    const previous = cwd();
    chdir(repo.dir);
    try {
      await expect(getEventCommits('push', { before: first, after: second })).resolves.toMatchObject({ count: 1 });
    } finally {
      chdir(previous);
    }
  });
});
