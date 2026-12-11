import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { devNull, tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { promisify } from 'node:util';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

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
  if (options.tag === true) return gitAcceptsTag(name);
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

let repository: string;

/**
 * Runs Git in the temporary repository, without the global and system
 * configuration, so that settings such as `tag.gpgSign` do not apply.
 *
 * @param args - The Git arguments.
 */
async function git(args: string[]): Promise<void> {
  await execFileAsync('git', args, {
    cwd: repository,
    env: { ...process.env, GIT_CONFIG_GLOBAL: devNull, GIT_CONFIG_NOSYSTEM: '1' },
  });
}

beforeAll(async () => {
  repository = await mkdtemp(join(tmpdir(), 'git-refs-'));
  await git(['init', '--quiet']);
  await git([
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.com',
    'commit',
    '--quiet',
    '--allow-empty',
    '-m',
    'init',
  ]);
});

afterAll(async () => {
  await rm(repository, { recursive: true, force: true });
});

/**
 * Creates and deletes a tag with Git itself, since `git check-ref-format` has
 * no option for tag names.
 *
 * @param name - The tag name.
 * @returns Whether Git accepts the name.
 */
async function gitAcceptsTag(name: string): Promise<boolean> {
  try {
    await git(['tag', '--', name]);
  } catch {
    return false;
  }
  await git(['tag', '--delete', '--', name]);
  return true;
}

const ONE_LEVEL = { allowOneLevel: true };
const BRANCH = { branch: true };
const TAG = { tag: true };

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
    ['v1.2.3', TAG],
    ['@scope/name/v1.2.3', TAG],
    ['@', TAG],
    ['a-', TAG],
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
    ['', TAG, 'empty'],
    ['-x', TAG, 'leading-dash'],
    ['v1..2', TAG, 'double-dot'],
    ['v1.lock', TAG, 'component-lock-suffix'],
  ])('rejects %j with %j as %s like Git', async (name, options, reason) => {
    expect(findRefNameProblem(name, options)).toMatchObject({ reason });
    expect(await gitAccepts(name, options)).toBe(false);
  });

  it('describes the problem', () => {
    expect(findRefNameProblem('refs/a..b')).toEqual({ reason: 'double-dot', message: 'contains ".."' });
    expect(findRefNameProblem('refs/a b')?.message).toBe('contains " "');
  });

  it('rejects the tag name HEAD', () => {
    // Older Git versions accept it, so it is not compared with Git.
    expect(findRefNameProblem('HEAD', TAG)).toEqual({ reason: 'head', message: 'is "HEAD"' });
  });

  it('rejects branch and tag combined', () => {
    // @ts-expect-error -- the types do not allow both
    expect(() => findRefNameProblem('main', { branch: true, tag: true })).toThrow(TypeError);
  });
});
