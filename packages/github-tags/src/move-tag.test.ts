import { createOctokit, type Octokit } from '@simbo/github-actions-octokit';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { FakeGitHub } from '../tests/fake-github.js';

import { moveTag } from './move-tag.js';
import { readTag } from './read-tag.js';

const repository = { owner: 'owner', repo: 'repo' };
const commit = 'a'.repeat(40);
const newCommit = 'b'.repeat(40);

let github: FakeGitHub;
let octokit: Octokit;

beforeEach(async () => {
  github = new FakeGitHub();
  await github.start();
  octokit = createOctokit('test-token', { baseUrl: github.baseUrl, throttle: { enabled: false } });
});

afterEach(async () => {
  await github.stop();
});

describe('moveTag', () => {
  it('creates a missing tag', async () => {
    await moveTag(octokit, repository, { tag: 'v1', commit, exists: false });

    await expect(readTag(octokit, repository, 'v1')).resolves.toEqual({ name: 'v1', commit, annotated: false });
  });

  it('moves an existing tag with a forced update', async () => {
    github.addLightweightTag('v1', commit);

    await moveTag(octokit, repository, { tag: 'v1', commit: newCommit, exists: true });

    await expect(readTag(octokit, repository, 'v1')).resolves.toEqual({
      name: 'v1',
      commit: newCommit,
      annotated: false,
    });
    expect(github.received.at(-2)).toMatchObject({ method: 'PATCH', body: { sha: newCommit, force: true } });
  });

  it('moves a tag as annotated tag', async () => {
    github.addLightweightTag('v1', commit);

    await moveTag(octokit, repository, { tag: 'v1', commit: newCommit, message: 'Latest v1', exists: true });

    await expect(readTag(octokit, repository, 'v1')).resolves.toEqual({
      name: 'v1',
      commit: newCommit,
      annotated: true,
      message: 'Latest v1',
    });
  });

  it('rejects creating a tag that exists', async () => {
    github.addLightweightTag('v1', commit);

    await expect(moveTag(octokit, repository, { tag: 'v1', commit: newCommit, exists: false })).rejects.toMatchObject({
      status: 422,
    });
  });
});
