import { describe, expect, it } from 'vitest';

import { parseRef } from './parse-ref.js';

describe('parseRef()', () => {
  it.each([
    ['refs/heads/feature/x', 'branch', 'feature/x'],
    ['refs/tags/@scope/name/v1.2.3', 'tag', '@scope/name/v1.2.3'],
    ['refs/remotes/origin/main', 'remote', 'origin/main'],
    ['refs/pull/123/merge', 'pull', '123/merge'],
    ['refs/notes/commits', 'other', 'notes/commits'],
  ])('parses %s', (ref, type, name) => {
    expect(parseRef(ref)).toEqual({ ref, type, name });
  });

  it.each(['main', 'v1.2.3', 'HEAD', 'refs/', 'refs/tags/', ''])('rejects %j', ref => {
    expect(parseRef(ref)).toBeUndefined();
  });
});
