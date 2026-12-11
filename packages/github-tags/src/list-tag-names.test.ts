import { createOctokit, type Octokit } from '@simbo/github-actions-octokit';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { FakeGitHub } from '../tests/fake-github.js';

import { listTagNames } from './list-tag-names.js';

const repository = { owner: 'owner', repo: 'repo' };
const commit = 'a'.repeat(40);

let github: FakeGitHub;
let octokit: Octokit;

beforeEach(async () => {
  github = new FakeGitHub();
  await github.start();
  octokit = createOctokit('test-token', { baseUrl: github.baseUrl, throttle: { enabled: false } });
  for (const name of ['v1', 'v1.0.0', 'v1.1.0', 'other/v1.0.0']) {
    github.addLightweightTag(name, commit);
  }
  github.refs.set('refs/heads/v1-branch', { type: 'commit', sha: commit });
});

afterEach(async () => {
  await github.stop();
});

describe('listTagNames', () => {
  it('lists all tags without a prefix', async () => {
    await expect(listTagNames(octokit, repository)).resolves.toEqual(['v1', 'v1.0.0', 'v1.1.0', 'other/v1.0.0']);
  });

  it('lists the tags that start with a prefix', async () => {
    await expect(listTagNames(octokit, repository, 'v1.')).resolves.toEqual(['v1.0.0', 'v1.1.0']);
  });

  it('reads all pages', async () => {
    github.pageSize = 1;

    await expect(listTagNames(octokit, repository, 'v')).resolves.toEqual(['v1', 'v1.0.0', 'v1.1.0']);
    expect(github.received).toHaveLength(3);
  });
});
