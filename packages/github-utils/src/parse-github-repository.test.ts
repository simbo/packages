import { describe, expect, it } from 'vitest';

import { GitHubRepositoryFormatError } from './github-repository-format-error.js';
import { parseGitHubRepository } from './parse-github-repository.js';

describe('parseGitHubRepository()', () => {
  it.each([
    ['owner/name', { host: 'github.com', owner: 'owner', name: 'name' }],
    [' owner/name\n', { host: 'github.com', owner: 'owner', name: 'name' }],
    ['github.example.com/my-org/my.repo', { host: 'github.example.com', owner: 'my-org', name: 'my.repo' }],
    ['my_org/.github', { host: 'github.com', owner: 'my_org', name: '.github' }],
    ['GitHub.Example.com/owner/name', { host: 'github.example.com', owner: 'owner', name: 'name' }],
    ['ghe.example.com:8443/owner/name', { host: 'ghe.example.com:8443', owner: 'owner', name: 'name' }],
  ])('parses %j', (value, repository) => {
    expect(parseGitHubRepository(value)).toEqual(repository);
  });

  it('takes another default host', () => {
    expect(parseGitHubRepository('owner/name', { defaultHost: 'github.example.com' })).toEqual({
      host: 'github.example.com',
      owner: 'owner',
      name: 'name',
    });
    expect(parseGitHubRepository('github.com/owner/name', { defaultHost: 'github.example.com' }).host).toBe(
      'github.com',
    );
  });

  it.each(['', 'name', 'a/b/c/d', 'owner/', '/name', 'owner/na me', 'owner/.', 'owner/..', 'host:port/owner/name'])(
    'rejects %j',
    value => {
      expect(() => parseGitHubRepository(value)).toThrow(GitHubRepositoryFormatError);
      expect(() => parseGitHubRepository(value)).toThrow(
        expect.objectContaining({ name: 'GitHubRepositoryFormatError', value }),
      );
    },
  );

  it('names the expected format', () => {
    expect(() => parseGitHubRepository('name')).toThrow(
      'Invalid repository "name" (expected [HOST/]OWNER/NAME, such as "owner/name").',
    );
  });
});
