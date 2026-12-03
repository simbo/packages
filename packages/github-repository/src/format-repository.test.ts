import { describe, expect, it } from 'vitest';

import { formatRepository } from './format-repository.js';
import { parseRepository } from './parse-repository.js';

describe('formatRepository()', () => {
  const repository = { host: 'github.example.com', owner: 'owner', name: 'name' };

  it('formats with the host', () => {
    expect(formatRepository(repository)).toBe('github.example.com/owner/name');
  });

  it('formats without the host', () => {
    expect(formatRepository(repository, { includeHost: false })).toBe('owner/name');
  });

  it('formats what parseRepository() parses', () => {
    expect(parseRepository(formatRepository(repository))).toEqual(repository);
  });
});
