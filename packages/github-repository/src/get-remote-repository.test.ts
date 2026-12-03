import { createGitFixture, type GitFixture } from '@simbo/git-fixture';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { getRemoteRepository } from './get-remote-repository.js';
import { GitHubRepositoryError } from './github-repository-error.js';

describe('getRemoteRepository()', () => {
  let fixture: GitFixture;

  beforeEach(async () => {
    fixture = await createGitFixture();
  });

  afterEach(async () => {
    await fixture[Symbol.asyncDispose]();
  });

  it('returns the repository of the origin remote', async () => {
    await fixture.git(['remote', 'add', 'origin', 'https://github.example.com/owner/name.git']);

    await expect(getRemoteRepository({ cwd: fixture.dir })).resolves.toEqual({
      host: 'github.example.com',
      owner: 'owner',
      name: 'name',
    });
  });

  it('reads another remote', async () => {
    await fixture.git(['remote', 'add', 'origin', 'git@github.com:fork/name.git']);
    await fixture.git(['remote', 'add', 'upstream', 'git@github.com:owner/name.git']);

    await expect(getRemoteRepository({ cwd: fixture.dir, remote: 'upstream' })).resolves.toEqual({
      host: 'github.com',
      owner: 'owner',
      name: 'name',
    });
  });

  it('rejects a missing remote', async () => {
    await expect(getRemoteRepository({ cwd: fixture.dir })).rejects.toBeInstanceOf(GitHubRepositoryError);
    await expect(getRemoteRepository({ cwd: fixture.dir })).rejects.toMatchObject({
      reason: 'missing-remote',
      message: 'Cannot read the URL of the Git remote "origin".',
      cause: expect.any(Error) as unknown,
    });
  });

  it('rejects a remote that is no repository URL', async () => {
    await fixture.git(['remote', 'add', 'origin', '/path/to/repository']);

    await expect(getRemoteRepository({ cwd: fixture.dir })).rejects.toMatchObject({
      reason: 'invalid-remote-url',
      value: '/path/to/repository',
      message: 'The Git remote "origin" has the URL "/path/to/repository", which is no GitHub repository URL.',
    });
  });
});
