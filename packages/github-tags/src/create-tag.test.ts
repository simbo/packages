import { createOctokit, type Octokit } from '@simbo/github-actions-octokit';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { FakeGitHub } from '../tests/fake-github.js';

import { createTag } from './create-tag.js';
import { GitHubTagError } from './github-tag-error.js';
import { readTag } from './read-tag.js';

const repository = { owner: 'owner', repo: 'repo' };
const commit = 'a'.repeat(40);
const otherCommit = 'b'.repeat(40);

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

describe('createTag', () => {
  it('creates a lightweight tag', async () => {
    await expect(createTag(octokit, repository, { tag: 'v1.0.0', commit })).resolves.toBe('created');

    await expect(readTag(octokit, repository, 'v1.0.0')).resolves.toEqual({ name: 'v1.0.0', commit, annotated: false });
    expect(github.tags.size).toBe(0);
  });

  it('creates an annotated tag', async () => {
    await expect(createTag(octokit, repository, { tag: 'v1.0.0', commit, message: 'Release' })).resolves.toBe(
      'created',
    );

    await expect(readTag(octokit, repository, 'v1.0.0')).resolves.toEqual({
      name: 'v1.0.0',
      commit,
      annotated: true,
      message: 'Release',
    });
  });

  it('accepts an existing tag of the same kind on the same commit', async () => {
    github.addAnnotatedTag('v1.0.0', { type: 'commit', sha: commit }, 'Another message');

    await expect(createTag(octokit, repository, { tag: 'v1.0.0', commit, message: 'Release' })).resolves.toBe('exists');
    expect(github.received.map(({ method }) => method)).not.toContain('POST');
  });

  it('rejects an existing tag on another commit', async () => {
    github.addLightweightTag('v1.0.0', otherCommit);

    const rejection = await createTag(octokit, repository, { tag: 'v1.0.0', commit }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(GitHubTagError);
    expect(rejection).toMatchObject({
      reason: 'conflict',
      tag: 'v1.0.0',
      message: `Failed to create the tag "v1.0.0": it already exists on ${otherCommit}, not on ${commit}.`,
    });
  });

  it('rejects an existing tag of another kind', async () => {
    github.addLightweightTag('v1.0.0', commit);

    await expect(createTag(octokit, repository, { tag: 'v1.0.0', commit, message: 'Release' })).rejects.toMatchObject({
      reason: 'conflict',
      message: `Failed to create the tag "v1.0.0": it already exists on ${commit} as a lightweight tag, not as an annotated tag.`,
    });
  });

  it('accepts a tag that another run created meanwhile as requested', async () => {
    github.intercept = ({ method, path }) => {
      if (method === 'POST' && path === 'refs') {
        github.addLightweightTag('v1.0.0', commit);
      }
      return;
    };

    await expect(createTag(octokit, repository, { tag: 'v1.0.0', commit })).resolves.toBe('exists');
  });

  it('rejects a tag that another run created meanwhile on another commit', async () => {
    github.intercept = ({ method, path }) => {
      if (method === 'POST' && path === 'refs') {
        github.addLightweightTag('v1.0.0', otherCommit);
      }
      return;
    };

    await expect(createTag(octokit, repository, { tag: 'v1.0.0', commit })).rejects.toMatchObject({
      reason: 'conflict',
    });
  });

  it('rejects a tag that is not allowed', async () => {
    github.intercept = ({ method, path }) =>
      method === 'POST' && path === 'refs'
        ? { status: 422, body: { message: 'Repository rule violations' } }
        : undefined;

    const rejection = await createTag(octokit, repository, { tag: 'v1.0.0', commit }).catch((error: unknown) => error);

    expect(rejection).toMatchObject({
      reason: 'not-allowed',
      message: 'Failed to create the tag "v1.0.0": it already exists or is not allowed.',
      cause: { status: 422 },
    });
  });

  it('rejects a tag that is not allowed when reading it again fails', async () => {
    let reads = 0;
    github.intercept = ({ method, path }) => {
      if (method === 'GET' && path.startsWith('ref/') && ++reads > 1) {
        return { status: 500, body: { message: 'Server Error' } };
      }
      return method === 'POST' && path === 'refs' ? { status: 422, body: { message: 'Not allowed' } } : undefined;
    };

    await expect(createTag(octokit, repository, { tag: 'v1.0.0', commit })).rejects.toMatchObject({
      reason: 'not-allowed',
    });
  });

  it('rejects with other errors of the API', async () => {
    github.intercept = ({ method, path }) =>
      method === 'POST' && path === 'refs' ? { status: 403, body: { message: 'Forbidden' } } : undefined;

    await expect(createTag(octokit, repository, { tag: 'v1.0.0', commit })).rejects.toMatchObject({ status: 403 });
  });
});
