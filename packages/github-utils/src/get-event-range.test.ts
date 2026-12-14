import { describe, expect, it } from 'vitest';

import { getEventRange } from './get-event-range.js';

const BASE = '1111111111111111111111111111111111111111';
const HEAD = 'abcdef0123456789abcdef0123456789abcdef01';
const SHORT_BASE = BASE.slice(0, 7);
const UPPERCASE_HEAD = HEAD.toUpperCase();
const ZERO = '0'.repeat(40);

/**
 * Creates the payload of a push event.
 *
 * @param before - The previous commit.
 * @param after - The new commit.
 * @param ref - The pushed ref.
 * @returns The payload.
 */
function push(before: string, after: string, ref: unknown = 'refs/heads/main'): Record<string, unknown> {
  return { before, after, ref };
}

describe('getEventRange', () => {
  it('reads the base and head of a pull request', () => {
    const payload = { pull_request: { base: { sha: BASE, ref: 'main' }, head: { sha: HEAD, ref: 'feature' } } };
    expect(getEventRange('pull_request', payload)).toEqual({
      event: 'pull_request',
      base: BASE,
      head: HEAD,
      ref: undefined,
    });
    expect(getEventRange('pull_request_target', payload)).toEqual({
      event: 'pull_request_target',
      base: BASE,
      head: HEAD,
      ref: undefined,
    });
  });

  it('reads the base and head of a merge group', () => {
    const payload = {
      merge_group: { base_sha: BASE, head_sha: HEAD, head_ref: 'refs/heads/gh-readonly-queue/main/x' },
    };
    expect(getEventRange('merge_group', payload)).toEqual({
      event: 'merge_group',
      base: BASE,
      head: HEAD,
      ref: undefined,
    });
  });

  it('reads the previous and new commit and the ref of a push', () => {
    expect(getEventRange('push', push(BASE, HEAD))).toEqual({
      event: 'push',
      base: BASE,
      head: HEAD,
      ref: 'refs/heads/main',
    });
  });

  it('has no ref for a push payload without a ref', () => {
    expect(getEventRange('push', { before: BASE, after: HEAD })?.ref).toBeUndefined();
    expect(getEventRange('push', push(BASE, HEAD, 7))?.ref).toBeUndefined();
  });

  it('has no base for a new branch or tag', () => {
    expect(getEventRange('push', push(ZERO, HEAD, 'refs/tags/v1.0.0'))).toEqual({
      event: 'push',
      base: undefined,
      head: HEAD,
      ref: 'refs/tags/v1.0.0',
    });
  });

  it('returns undefined for a deleted ref', () => {
    expect(getEventRange('push', push(BASE, ZERO))).toBeUndefined();
  });

  it('returns undefined for missing or invalid SHAs', () => {
    expect(getEventRange('push', {})).toBeUndefined();
    expect(getEventRange('push', push(SHORT_BASE, HEAD))).toBeUndefined();
    expect(getEventRange('push', push(BASE, UPPERCASE_HEAD))).toBeUndefined();
    expect(getEventRange('pull_request', { pull_request: { base: { sha: BASE } } })).toBeUndefined();
    expect(getEventRange('merge_group', { merge_group: { base_sha: 1, head_sha: HEAD } })).toBeUndefined();
    expect(getEventRange('pull_request', null)).toBeUndefined();
  });

  it('returns undefined for events without a range', () => {
    expect(getEventRange('workflow_dispatch', push(BASE, HEAD))).toBeUndefined();
    expect(getEventRange('', push(BASE, HEAD))).toBeUndefined();
  });
});
