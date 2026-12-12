import { afterEach, describe, expect, it, vi } from 'vitest';

import { parseList } from './parse-list.js';

describe('parseList', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns one value per line', () => {
    vi.stubEnv('INPUT_ASSETS', 'dist/a.tgz\ndist/b.tgz\nSHA256SUMS');
    expect(parseList('assets')).toEqual(['dist/a.tgz', 'dist/b.tgz', 'SHA256SUMS']);
  });

  it('trims each line', () => {
    vi.stubEnv('INPUT_ASSETS', '  dist/a.tgz \n\tdist/b.tgz\t');
    expect(parseList('assets')).toEqual(['dist/a.tgz', 'dist/b.tgz']);
  });

  it('keeps whitespace inside a line', () => {
    vi.stubEnv('INPUT_ASSETS', ' release notes.md ');
    expect(parseList('assets')).toEqual(['release notes.md']);
  });

  it('drops empty lines and lines of only whitespace', () => {
    vi.stubEnv('INPUT_ASSETS', '\na.tgz\n\n   \n\t\nb.tgz\n');
    expect(parseList('assets')).toEqual(['a.tgz', 'b.tgz']);
  });

  it('splits lines that end with CRLF', () => {
    vi.stubEnv('INPUT_ASSETS', 'a.tgz\r\nb.tgz\r\n');
    expect(parseList('assets')).toEqual(['a.tgz', 'b.tgz']);
  });

  it('splits lines that end with CR', () => {
    vi.stubEnv('INPUT_ASSETS', 'a.tgz\rb.tgz\r\rc.tgz');
    expect(parseList('assets')).toEqual(['a.tgz', 'b.tgz', 'c.tgz']);
  });

  it('keeps duplicates and the order of the lines', () => {
    vi.stubEnv('INPUT_ASSETS', 'b.tgz\na.tgz\nb.tgz');
    expect(parseList('assets')).toEqual(['b.tgz', 'a.tgz', 'b.tgz']);
  });

  it('returns an empty array if the input is empty', () => {
    vi.stubEnv('INPUT_ASSETS', '');
    expect(parseList('assets')).toEqual([]);
  });

  it('returns an empty array if the input has only whitespace', () => {
    vi.stubEnv('INPUT_ASSETS', ' \n \r\n ');
    expect(parseList('assets')).toEqual([]);
  });

  it('returns an empty array if the input is not set', () => {
    vi.stubEnv('INPUT_ASSETS', undefined);
    expect(parseList('assets')).toEqual([]);
  });
});
