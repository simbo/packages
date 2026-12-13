import { describe, expect, it } from 'vitest';

import { parseRemoteUrl } from './parse-remote-url.js';

describe('parseRemoteUrl()', () => {
  it.each([
    ['git@github.com:owner/name.git', 'github.com'],
    ['github.com:owner/name', 'github.com'],
    ['https://github.com/owner/name.git', 'github.com'],
    ['https://github.com/owner/name', 'github.com'],
    ['https://github.com/owner/name.git\n', 'github.com'],
    ['https://user@github.example.com/owner/name/', 'github.example.com'],
    ['ssh://git@github.com/owner/name.git', 'github.com'],
    ['ssh://git@github.com:22/owner/name.git', 'github.com'],
    ['git@github.com:/owner/name.git', 'github.com'],
    ['git@GitHub.com:owner/name.git', 'github.com'],
    ['https://GitHub.com/owner/name.git', 'github.com'],
    ['https://ghe.example.com:8443/owner/name.git', 'ghe.example.com:8443'],
  ])('parses %j', (url, host) => {
    expect(parseRemoteUrl(url)).toEqual({ host, owner: 'owner', name: 'name' });
  });

  it('keeps dots in the name', () => {
    expect(parseRemoteUrl('git@github.com:owner/owner.github.io.git')).toEqual({
      host: 'github.com',
      owner: 'owner',
      name: 'owner.github.io',
    });
  });

  it.each([
    '/path/to/repository',
    'file:///path/to/repository',
    'https://github.com/owner',
    'https://github.com/owner/name/tree/main',
    'git@github.com:owner/..',
    'C:/owner/name',
    'not a url',
    '',
  ])('rejects %j', url => {
    expect(parseRemoteUrl(url)).toBeUndefined();
  });
});
