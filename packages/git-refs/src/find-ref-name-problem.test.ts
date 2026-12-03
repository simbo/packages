import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import { describe, expect, it } from 'vitest';

import { findRefNameProblem } from './find-ref-name-problem.js';
import type { RefNameOptions } from './git-refs.types.js';

const execFileAsync = promisify(execFile);

/**
 * Checks a ref name with Git itself.
 *
 * @param name - The ref name.
 * @param options - The options, passed as flags.
 * @returns Whether Git accepts the name.
 */
async function gitAccepts(name: string, options: RefNameOptions): Promise<boolean> {
  const flags = [
    ...(options.allowOneLevel === true ? ['--allow-onelevel'] : []),
    ...(options.branch === true ? ['--branch'] : []),
  ];
  try {
    await execFileAsync('git', ['check-ref-format', ...flags, name]);
    return true;
  } catch {
    return false;
  }
}

const ONE_LEVEL = { allowOneLevel: true };
const BRANCH = { branch: true };

describe('findRefNameProblem()', () => {
  it.each<[string, RefNameOptions]>([
    ['refs/heads/main', {}],
    ['refs/tags/v1.2.3', {}],
    ['refs/tags/@scope/name/v1.2.3', {}],
    ['refs/tags/name@1.2.3+sha.5', {}],
    ['refs/tags/@', {}],
    ['refs/-x', {}],
    ['refs/a.b/c-d_e', {}],
    ['HEAD', ONE_LEVEL],
    ['v1.2.3', ONE_LEVEL],
    ['main', BRANCH],
    ['feature/a-b', BRANCH],
  ])('accepts %j with %j like Git', async (name, options) => {
    expect(findRefNameProblem(name, options)).toBeUndefined();
    expect(await gitAccepts(name, options)).toBe(true);
  });

  it.each<[string, RefNameOptions, string]>([
    ['', ONE_LEVEL, 'empty'],
    ['@', ONE_LEVEL, 'at-sign'],
    ['refs/a b', {}, 'forbidden-character'],
    ['refs/a\tb', {}, 'forbidden-character'],
    ['refs/a~1', {}, 'forbidden-character'],
    ['refs/a^', {}, 'forbidden-character'],
    ['refs/a:b', {}, 'forbidden-character'],
    ['refs/a?', {}, 'forbidden-character'],
    ['refs/a*', {}, 'forbidden-character'],
    ['refs/a[b', {}, 'forbidden-character'],
    ['refs/a\\b', {}, 'forbidden-character'],
    ['refs/a\u{7F}', {}, 'forbidden-character'],
    ['refs/a..b', {}, 'double-dot'],
    ['refs/a@{b', {}, 'at-brace'],
    ['/refs/a', {}, 'leading-slash'],
    ['refs/a/', {}, 'trailing-slash'],
    ['refs//a', {}, 'double-slash'],
    ['refs/a.', {}, 'trailing-dot'],
    ['refs/.a', {}, 'component-leading-dot'],
    ['refs/a/.b', {}, 'component-leading-dot'],
    ['refs/a.lock/b', {}, 'component-lock-suffix'],
    ['refs/a/b.lock', {}, 'component-lock-suffix'],
    ['main', {}, 'one-level'],
    ['', BRANCH, 'empty'],
    ['-x', BRANCH, 'leading-dash'],
    ['HEAD', BRANCH, 'head'],
    ['a..b', BRANCH, 'double-dot'],
    ['a.lock', BRANCH, 'component-lock-suffix'],
  ])('rejects %j with %j as %s like Git', async (name, options, reason) => {
    expect(findRefNameProblem(name, options)).toMatchObject({ reason });
    expect(await gitAccepts(name, options)).toBe(false);
  });

  it('describes the problem', () => {
    expect(findRefNameProblem('refs/a..b')).toEqual({ reason: 'double-dot', message: 'contains ".."' });
    expect(findRefNameProblem('refs/a b')?.message).toBe('contains " "');
  });
});
