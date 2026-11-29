import { describe, expect, it } from 'vitest';

import {
  hasLeadingSlash,
  hasTrailingSlash,
  slashJoin,
  withLeadingSlash,
  withoutLeadingSlash,
  withoutSlashes,
  withoutTrailingSlash,
  withSlashes,
  withTrailingSlash,
} from './path-slashes.js';

describe('hasLeadingSlash', () => {
  it.each([
    ['/foo', true],
    ['/', true],
    ['//foo', true],
    ['foo', false],
    ['foo/', false],
    ['', false],
  ])('returns %s for %j', (path, expected) => {
    expect(hasLeadingSlash(path)).toBe(expected);
  });
});

describe('hasTrailingSlash', () => {
  it.each([
    ['foo/', true],
    ['/', true],
    ['foo//', true],
    ['foo', false],
    ['/foo', false],
    ['', false],
  ])('returns %s for %j', (path, expected) => {
    expect(hasTrailingSlash(path)).toBe(expected);
  });
});

describe('withLeadingSlash', () => {
  it.each([
    ['foo', '/foo'],
    ['/foo', '/foo'],
    ['foo/', '/foo/'],
    ['//foo', '//foo'],
    ['', '/'],
  ])('turns %j into %j', (path, expected) => {
    expect(withLeadingSlash(path)).toBe(expected);
  });
});

describe('withTrailingSlash', () => {
  it.each([
    ['foo', 'foo/'],
    ['foo/', 'foo/'],
    ['/foo', '/foo/'],
    ['foo//', 'foo//'],
    ['', '/'],
  ])('turns %j into %j', (path, expected) => {
    expect(withTrailingSlash(path)).toBe(expected);
  });
});

describe('withSlashes', () => {
  it.each([
    ['foo', '/foo/'],
    ['/foo', '/foo/'],
    ['foo/', '/foo/'],
    ['/foo/', '/foo/'],
    ['/', '/'],
    ['', '/'],
  ])('turns %j into %j', (path, expected) => {
    expect(withSlashes(path)).toBe(expected);
  });
});

describe('withoutLeadingSlash', () => {
  it.each([
    ['/foo', 'foo'],
    ['foo', 'foo'],
    ['/foo/', 'foo/'],
    ['//foo', '/foo'],
    ['/', ''],
    ['', ''],
  ])('turns %j into %j', (path, expected) => {
    expect(withoutLeadingSlash(path)).toBe(expected);
  });
});

describe('withoutTrailingSlash', () => {
  it.each([
    ['foo/', 'foo'],
    ['foo', 'foo'],
    ['/foo/', '/foo'],
    ['foo//', 'foo/'],
    ['/', ''],
    ['', ''],
  ])('turns %j into %j', (path, expected) => {
    expect(withoutTrailingSlash(path)).toBe(expected);
  });
});

describe('withoutSlashes', () => {
  it.each([
    ['/foo/', 'foo'],
    ['/foo', 'foo'],
    ['foo/', 'foo'],
    ['foo', 'foo'],
    ['//foo//', '/foo/'],
    ['/', ''],
    ['', ''],
  ])('turns %j into %j', (path, expected) => {
    expect(withoutSlashes(path)).toBe(expected);
  });
});

describe('slashJoin', () => {
  it('joins parts with single slashes', () => {
    expect(slashJoin('foo/', '/bar', 'baz/', '/boom')).toBe('foo/bar/baz/boom');
    expect(slashJoin('foo', 'bar', 'baz')).toBe('foo/bar/baz');
  });

  it('keeps the leading slash of the first part and the trailing slash of the last part', () => {
    expect(slashJoin('/foo/', '/bar/', '/baz/')).toBe('/foo/bar/baz/');
    expect(slashJoin('foo', 'bar')).toBe('foo/bar');
  });

  it('returns a single part unchanged', () => {
    expect(slashJoin('/foo/')).toBe('/foo/');
    expect(slashJoin('foo')).toBe('foo');
    expect(slashJoin(['/foo/'])).toBe('/foo/');
  });

  it('flattens arrays of parts', () => {
    expect(slashJoin(['foo/', '/bar'], 'baz', ['/boom/'])).toBe('foo/bar/baz/boom/');
    expect(slashJoin(['/foo', 'bar'], [], 'baz')).toBe('/foo/bar/baz');
  });

  it('removes only one slash on each side of a part', () => {
    expect(slashJoin('foo//', '//bar')).toBe('foo///bar');
  });

  it('joins empty parts with a slash', () => {
    expect(slashJoin('foo', '', 'bar')).toBe('foo//bar');
  });

  it('returns an empty string without parts', () => {
    expect(slashJoin()).toBe('');
    expect(slashJoin([])).toBe('');
  });
});
