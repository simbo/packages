import { describe, expect, it } from 'vitest';

import {
  collapseSlashes,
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
    ['//foo', 'foo'],
    ['///', ''],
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
    ['foo//', 'foo'],
    ['///', ''],
    ['/', ''],
    ['', ''],
  ])('turns %j into %j', (path, expected) => {
    expect(withoutTrailingSlash(path)).toBe(expected);
  });
});

describe.each([
  ['withoutLeadingSlash', withoutLeadingSlash],
  ['withoutTrailingSlash', withoutTrailingSlash],
  ['withoutSlashes', withoutSlashes],
  ['slashJoin', (path: string) => slashJoin('foo', path, 'bar')],
])('%s with long runs of slashes', (_name, fn) => {
  const runs = '/'.repeat(100_000);

  it.each([
    ['before other characters', `${runs}x`],
    ['after other characters', `x${runs}`],
    ['between other characters', `x${runs}x`],
  ])('takes linear time %s', (_case, path) => {
    const start = Date.now();
    fn(path);
    expect(Date.now() - start).toBeLessThan(1000);
  });
});

describe('withoutSlashes', () => {
  it.each([
    ['/foo/', 'foo'],
    ['/foo', 'foo'],
    ['foo/', 'foo'],
    ['foo', 'foo'],
    ['//foo//', 'foo'],
    ['//foo/bar//', 'foo/bar'],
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
    expect(slashJoin('foo//', '//bar')).toBe('foo/bar');
  });

  it('keeps the leading slash of the first part and the trailing slash of the last part', () => {
    expect(slashJoin('/foo/', '/bar/', '/baz/')).toBe('/foo/bar/baz/');
    expect(slashJoin('//foo', 'bar//')).toBe('/foo/bar/');
    expect(slashJoin('/', 'foo')).toBe('/foo');
    expect(slashJoin('foo', '/')).toBe('foo/');
  });

  it('keeps slashes inside parts', () => {
    expect(slashJoin('/foo/bar/', 'baz/boom')).toBe('/foo/bar/baz/boom');
    expect(slashJoin('foo//bar', 'baz')).toBe('foo//bar/baz');
  });

  it('reduces a single part to one slash on each side', () => {
    expect(slashJoin('/foo/')).toBe('/foo/');
    expect(slashJoin('foo')).toBe('foo');
    expect(slashJoin('//foo//')).toBe('/foo/');
    expect(slashJoin('/')).toBe('/');
    expect(slashJoin('///')).toBe('/');
  });

  it('ignores empty parts', () => {
    expect(slashJoin('', 'foo')).toBe('foo');
    expect(slashJoin('', '/foo')).toBe('/foo');
    expect(slashJoin('foo/', '')).toBe('foo/');
    expect(slashJoin('foo', '', 'bar')).toBe('foo/bar');
    expect(slashJoin('', '')).toBe('');
  });

  it('skips parts that consist only of slashes between other parts', () => {
    expect(slashJoin('foo', '/', 'bar')).toBe('foo/bar');
    expect(slashJoin('foo', '//', 'bar')).toBe('foo/bar');
  });

  it('joins URLs', () => {
    expect(slashJoin('https://example.com/', '/api/', 'users')).toBe('https://example.com/api/users');
  });

  it('flattens arrays of parts', () => {
    expect(slashJoin(['foo/', '/bar'], 'baz', ['/boom/'])).toBe('foo/bar/baz/boom/');
    expect(slashJoin(['/foo', 'bar'], [], 'baz')).toBe('/foo/bar/baz');
  });

  it('accepts readonly arrays', () => {
    const parts = ['/foo', 'bar/'] as const;
    expect(slashJoin(parts)).toBe('/foo/bar/');
  });

  it('returns an empty string without parts', () => {
    expect(slashJoin()).toBe('');
    expect(slashJoin([])).toBe('');
  });
});

describe('collapseSlashes', () => {
  it.each([
    ['foo//bar///baz', 'foo/bar/baz'],
    ['//foo//', '/foo/'],
    ['///', '/'],
    ['/foo/bar/', '/foo/bar/'],
    ['foo', 'foo'],
    ['', ''],
  ])('turns %j into %j', (path, expected) => {
    expect(collapseSlashes(path)).toBe(expected);
  });

  it.each([
    ['https://example.com//foo//bar', 'https://example.com/foo/bar'],
    ['file:///foo//bar', 'file:///foo/bar'],
    ['git+ssh://host//repo', 'git+ssh://host/repo'],
  ])('keeps the slashes after the scheme of %j', (url, expected) => {
    expect(collapseSlashes(url)).toBe(expected);
  });

  it('collapses slashes after a colon that is not a scheme', () => {
    expect(collapseSlashes('/foo/bar://baz')).toBe('/foo/bar:/baz');
    expect(collapseSlashes('1a://foo')).toBe('1a:/foo');
  });
});
