import { createGitFixture, type GitFixture } from '@simbo/git-fixture';
import { UserFacingError } from '@simbo/user-facing-error';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { getOriginRepository, parseRemoteUrl, parseRepositoryOption } from './github-repository.js';

describe('parseRepositoryOption()', () => {
  it.each([
    ['owner/name', { host: 'github.com', owner: 'owner', name: 'name' }],
    ['github.example.com/my-org/my.repo', { host: 'github.example.com', owner: 'my-org', name: 'my.repo' }],
  ])('parses %s', (value, repository) => {
    expect(parseRepositoryOption(value)).toEqual(repository);
  });

  it.each(['name', 'a/b/c/d', 'owner/', '/name', 'owner/na me'])('rejects %j', value => {
    expect(() => parseRepositoryOption(value)).toThrow(UserFacingError);
  });
});

describe('parseRemoteUrl()', () => {
  it.each([
    ['git@github.com:owner/name.git', 'github.com'],
    ['github.com:owner/name', 'github.com'],
    ['https://github.com/owner/name.git', 'github.com'],
    ['https://github.com/owner/name', 'github.com'],
    ['https://user@github.example.com/owner/name/', 'github.example.com'],
    ['ssh://git@github.com/owner/name.git', 'github.com'],
    ['ssh://git@github.com:22/owner/name.git', 'github.com'],
  ])('parses %s', (url, host) => {
    expect(parseRemoteUrl(url)).toEqual({ host, owner: 'owner', name: 'name' });
  });

  it.each(['/path/to/repository', 'file:///path/to/repository', 'https://github.com/owner', 'not a url', ''])(
    'rejects %j',
    url => {
      expect(parseRemoteUrl(url)).toBeUndefined();
    },
  );
});

describe('getOriginRepository()', () => {
  let fixture: GitFixture;

  beforeEach(async () => {
    fixture = await createGitFixture();
  });

  afterEach(async () => {
    await fixture[Symbol.asyncDispose]();
  });

  it('returns the repository of the origin remote', async () => {
    await fixture.git(['remote', 'add', 'origin', 'https://github.example.com/owner/name.git']);

    await expect(getOriginRepository(fixture.dir)).resolves.toEqual({
      host: 'github.example.com',
      owner: 'owner',
      name: 'name',
    });
  });

  it('rejects a repository without origin', async () => {
    await expect(getOriginRepository(fixture.dir)).rejects.toThrow(UserFacingError);
    await expect(getOriginRepository(fixture.dir)).rejects.toMatchObject({
      hint: 'Pass the repository with --repo OWNER/NAME.',
    });
  });

  it('rejects an origin that is no GitHub repository URL', async () => {
    await fixture.git(['remote', 'add', 'origin', '/path/to/repository']);

    await expect(getOriginRepository(fixture.dir)).rejects.toThrow(
      'The "origin" remote "/path/to/repository" is no GitHub repository URL.',
    );
  });
});
