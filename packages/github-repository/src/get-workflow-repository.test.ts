import { describe, expect, it } from 'vitest';

import { getWorkflowRepository } from './get-workflow-repository.js';
import { GitHubRepositoryError } from './github-repository-error.js';

describe('getWorkflowRepository()', () => {
  it('reads GITHUB_REPOSITORY and the host of GITHUB_SERVER_URL', () => {
    expect(
      getWorkflowRepository({ GITHUB_REPOSITORY: 'owner/name', GITHUB_SERVER_URL: 'https://github.example.com' }),
    ).toEqual({ host: 'github.example.com', owner: 'owner', name: 'name' });
  });

  it('keeps the port of GITHUB_SERVER_URL', () => {
    expect(
      getWorkflowRepository({ GITHUB_REPOSITORY: 'owner/name', GITHUB_SERVER_URL: 'https://GHE.example.com:8443/' }),
    ).toEqual({ host: 'ghe.example.com:8443', owner: 'owner', name: 'name' });
  });

  it('defaults to github.com', () => {
    expect(getWorkflowRepository({ GITHUB_REPOSITORY: 'owner/name' })).toEqual({
      host: 'github.com',
      owner: 'owner',
      name: 'name',
    });
  });

  it.each([{}, { GITHUB_REPOSITORY: ' ' }])('rejects a missing GITHUB_REPOSITORY in %j', env => {
    expect(() => getWorkflowRepository(env)).toThrow(expect.objectContaining({ reason: 'missing-environment' }));
  });

  it.each([
    [{ GITHUB_REPOSITORY: 'name' }, 'name'],
    [{ GITHUB_REPOSITORY: 'github.com/owner/name' }, 'github.com/owner/name'],
    [{ GITHUB_REPOSITORY: 'owner/..' }, 'owner/..'],
    [{ GITHUB_REPOSITORY: 'owner/name', GITHUB_SERVER_URL: 'not a url' }, 'not a url'],
  ])('rejects %j', (env, value) => {
    expect(() => getWorkflowRepository(env)).toThrow(GitHubRepositoryError);
    expect(() => getWorkflowRepository(env)).toThrow(expect.objectContaining({ reason: 'invalid-environment', value }));
  });
});
