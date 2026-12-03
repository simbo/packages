import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import { describe, expect, it } from 'vitest';

import { findRefNameProblem } from './git-ref.js';

const execFileAsync = promisify(execFile);

/**
 * Checks a tag name with Git itself.
 *
 * @param name - The tag name.
 * @returns Whether Git accepts `refs/tags/<name>`.
 */
async function gitAccepts(name: string): Promise<boolean> {
  try {
    await execFileAsync('git', ['check-ref-format', `refs/tags/${name}`]);
    return true;
  } catch {
    return false;
  }
}

describe('findRefNameProblem()', () => {
  it.each(['v1.2.3', '@scope/name/v1.2.3', 'name@1.2.3+sha.5', 'a.b/c-d_e', '@'])('accepts %j like Git', async name => {
    expect(findRefNameProblem(name)).toBeUndefined();
    expect(await gitAccepts(name)).toBe(true);
  });

  it.each([
    ['v 1', 'has " "'],
    ['v1..2', 'has ".."'],
    ['v@{1', 'has "@{"'],
    ['/v1', 'starts with "/"'],
    ['v1/', 'ends with "/"'],
    ['a//v1', 'has "//"'],
    ['v1.', 'ends with "."'],
    ['a/.v1', 'has a path component that starts with "."'],
    ['a.lock/v1', 'has a path component that ends with ".lock"'],
  ])('rejects %j like Git', async (name, problem) => {
    expect(findRefNameProblem(name)).toBe(problem);
    expect(await gitAccepts(name)).toBe(false);
  });
});
