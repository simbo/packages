import { describe, expect, it } from 'vitest';

import { readEventString, readEventValue } from './read-event-value.js';

const payload: unknown = {
  action: 'labeled',
  number: 7,
  pull_request: {
    title: 'Add feature',
    body: null,
    draft: false,
    labels: [{ name: 'bug' }, 'not-an-object', null, { name: 3 }],
    head: { ref: 'feature' },
  },
};

describe('readEventValue', () => {
  it('returns the payload for an empty path', () => {
    expect(readEventValue(payload)).toBe(payload);
  });

  it('reads nested values of objects', () => {
    expect(readEventValue(payload, 'pull_request', 'head', 'ref')).toBe('feature');
    expect(readEventValue(payload, 'pull_request', 'head')).toEqual({ ref: 'feature' });
    expect(readEventValue(payload, 'pull_request', 'draft')).toBe(false);
    expect(readEventValue(payload, 'pull_request', 'body')).toBeNull();
  });

  it('reads entries of arrays by index', () => {
    expect(readEventValue(payload, 'pull_request', 'labels', 0, 'name')).toBe('bug');
    expect(readEventValue(payload, 'pull_request', 'labels', '0', 'name')).toBe('bug');
    expect(readEventValue(payload, 'pull_request', 'labels', 1)).toBe('not-an-object');
    expect(readEventValue(payload, 'pull_request', 'labels', 9)).toBeUndefined();
  });

  it('returns undefined for missing keys', () => {
    expect(readEventValue(payload, 'repository', 'name')).toBeUndefined();
    expect(readEventValue({}, 'pull_request')).toBeUndefined();
  });

  it('returns undefined for paths through null and primitives', () => {
    expect(readEventValue(payload, 'pull_request', 'body', 'length')).toBeUndefined();
    expect(readEventValue(payload, 'pull_request', 'labels', 2, 'name')).toBeUndefined();
    expect(readEventValue(payload, 'pull_request', 'labels', 1, 'length')).toBeUndefined();
    expect(readEventValue(payload, 'number', 'toFixed')).toBeUndefined();
    expect(readEventValue(payload, 'pull_request', 'draft', 'valueOf')).toBeUndefined();
  });

  it.each([null, undefined, 'push', 42, true])('returns undefined for a path into %j', value => {
    expect(readEventValue(value, 'pull_request')).toBeUndefined();
  });

  it('does not read inherited properties', () => {
    expect(readEventValue(payload, 'constructor')).toBeUndefined();
    expect(readEventValue(payload, '__proto__')).toBeUndefined();
    expect(readEventValue(payload, 'pull_request', 'labels', 'map')).toBeUndefined();
  });

  it('reads only entries of arrays', () => {
    expect(readEventValue(payload, 'pull_request', 'labels', 'length')).toBeUndefined();
    expect(readEventValue(payload, 'pull_request', 'labels', -1)).toBeUndefined();
    expect(readEventValue(payload, 'pull_request', 'labels', 0.5)).toBeUndefined();
  });

  it('reads an own __proto__ key of parsed JSON as a value', () => {
    const parsed: unknown = JSON.parse('{"__proto__":{"polluted":true}}');
    expect(readEventValue(parsed, '__proto__', 'polluted')).toBe(true);
    expect(readEventValue({}, 'polluted')).toBeUndefined();
  });
});

describe('readEventString', () => {
  it('reads nested strings', () => {
    expect(readEventString(payload, 'action')).toBe('labeled');
    expect(readEventString(payload, 'pull_request', 'head', 'ref')).toBe('feature');
  });

  it('reads the names of labels from an array of objects', () => {
    const labels = readEventValue(payload, 'pull_request', 'labels');
    const names = Array.isArray(labels) ? labels.map(label => readEventString(label, 'name')) : [];
    expect(names).toEqual(['bug', '', '', '']);
  });

  it('returns an empty string for values that are not strings', () => {
    expect(readEventString(payload, 'number')).toBe('');
    expect(readEventString(payload, 'pull_request', 'draft')).toBe('');
    expect(readEventString(payload, 'pull_request', 'body')).toBe('');
    expect(readEventString(payload, 'pull_request', 'head')).toBe('');
    expect(readEventString(payload, 'pull_request', 'labels')).toBe('');
  });

  it('returns an empty string for missing values and paths through primitives', () => {
    expect(readEventString(payload, 'repository', 'name')).toBe('');
    expect(readEventString(payload, 'action', 'length')).toBe('');
    expect(readEventString(null, 'action')).toBe('');
  });
});
