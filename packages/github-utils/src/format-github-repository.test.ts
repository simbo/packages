import { describe, expect, it } from 'vitest';

import { formatGitHubRepository } from './format-github-repository.js';
import { parseGitHubRepository } from './parse-github-repository.js';

describe('formatGitHubRepository()', () => {
  const repository = { host: 'github.example.com', owner: 'owner', name: 'name' };

  it('formats with the host', () => {
    expect(formatGitHubRepository(repository)).toBe('github.example.com/owner/name');
  });

  it('formats without the host', () => {
    expect(formatGitHubRepository(repository, { includeHost: false })).toBe('owner/name');
  });

  it('formats what parseGitHubRepository() parses', () => {
    expect(parseGitHubRepository(formatGitHubRepository(repository))).toEqual(repository);
  });
});
