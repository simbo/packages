import { createOctokit, type Octokit } from '@simbo/github-actions-octokit';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { FakeGitHub } from '../tests/fake-github.js';

import { GitHubTagError } from './github-tag-error.js';
import { MAX_TAG_DEPTH } from './github-tags-constants.js';
import { readTag } from './read-tag.js';

const repository = { owner: 'owner', repo: 'repo' };
const commit = 'a'.repeat(40);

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

describe('readTag', () => {
  it('returns undefined for a missing tag', async () => {
    await expect(readTag(octokit, repository, 'v1.0.0')).resolves.toBeUndefined();
  });

  it('reads a lightweight tag', async () => {
    github.addLightweightTag('v1.0.0', commit);

    await expect(readTag(octokit, repository, 'v1.0.0')).resolves.toEqual({
      name: 'v1.0.0',
      commit,
      annotated: false,
    });
  });

  it('reads an annotated tag with its message', async () => {
    github.addAnnotatedTag('v1.0.0', { type: 'commit', sha: commit }, 'Release 1.0.0\n\n');

    await expect(readTag(octokit, repository, 'v1.0.0')).resolves.toEqual({
      name: 'v1.0.0',
      commit,
      annotated: true,
      message: 'Release 1.0.0',
    });
  });

  it('follows nested annotated tags and keeps the outer message', async () => {
    github.addAnnotatedTag('inner', { type: 'commit', sha: commit }, 'Inner');
    const inner = github.refs.get('refs/tags/inner')?.sha ?? '';
    github.addAnnotatedTag('outer', { type: 'tag', sha: inner }, 'Outer');

    await expect(readTag(octokit, repository, 'outer')).resolves.toEqual({
      name: 'outer',
      commit,
      annotated: true,
      message: 'Outer',
    });
  });

  it('rejects a tag that does not point to a commit', async () => {
    github.addAnnotatedTag('tree', { type: 'tree', sha: commit }, 'A tree');

    const rejection = await readTag(octokit, repository, 'tree').catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(GitHubTagError);
    expect(rejection).toMatchObject({ reason: 'not-a-commit', tag: 'tree' });
  });

  it('gives up after the maximum depth of nested tags', async () => {
    let object = { type: 'commit', sha: commit };
    for (let depth = 0; depth <= MAX_TAG_DEPTH; depth++) {
      object = { type: 'tag', sha: github.addAnnotatedTag(`level-${depth}`, object, `Level ${depth}`) };
    }

    await expect(readTag(octokit, repository, `level-${MAX_TAG_DEPTH}`)).rejects.toMatchObject({
      reason: 'not-a-commit',
    });
  });

  it('rejects with other errors of the API', async () => {
    github.intercept = () => ({ status: 500, body: { message: 'Server Error' } });

    await expect(readTag(octokit, repository, 'v1.0.0')).rejects.toMatchObject({ status: 500 });
  });
});
