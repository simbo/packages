import { resolve } from 'node:path';

import type { Package } from '@changesets/types';
import { git } from '@simbo/git-exec';
import isPathInside from 'is-path-inside';
import picomatch from 'picomatch';

import type { StatefulMatcher } from './internal.types.js';
import { compareStrings, rootRelative } from './paths.js';

/**
 * Assigns the changed files to packages and keeps those that match the
 * patterns as `getChangedPackagesSinceRef()` does: the same diff, nested
 * packages first, and the same matching. Unlike it, files in directories whose
 * names start with two dots, such as `..config/`, belong to their package.
 *
 * @param rootDir - The root directory.
 * @param mergeBase - The commit to compare the working tree with.
 * @param packages - The packages.
 * @param patterns - The `changedFilePatterns`.
 * @returns The matching files relative to the root, by package directory.
 */
export async function changedFilesByPackage(
  rootDir: string,
  mergeBase: string,
  packages: readonly Package[],
  patterns: readonly string[],
): Promise<Map<string, string[]>> {
  const diff = await git(['diff', '--name-only', '--no-relative', mergeBase], { cwd: rootDir });
  const repoRoot = resolve(rootDir, await git(['rev-parse', '--show-cdup'], { cwd: rootDir }));
  const remaining = diff
    .split('\n')
    .filter(Boolean)
    .map(file => resolve(repoRoot, file));
  const matchers = patterns.map(pattern => picomatch(pattern, undefined, true));
  const filesByDir = new Map<string, string[]>();

  const nestedFirst = packages.toSorted((a, b) => b.dir.length - a.dir.length);
  for (const pkg of nestedFirst) {
    const files: string[] = [];
    for (let index = remaining.length - 1; index >= 0; index--) {
      const file = remaining[index];
      if (file !== pkg.dir && !isPathInside(file, pkg.dir)) continue;
      remaining.splice(index, 1);
      if (matchesPatterns(file.slice(pkg.dir.length + 1), matchers)) files.push(rootRelative(rootDir, file));
    }
    filesByDir.set(pkg.dir, files.toSorted(compareStrings));
  }
  return filesByDir;
}

/**
 * Matches a path as `globMatchSome()` of `@changesets/git` does: the first
 * positive pattern that matches includes it, and a later negated pattern that
 * does not match excludes it again.
 *
 * @param path - The path relative to the package directory.
 * @param matchers - The matchers of the patterns, in order.
 * @returns Whether the path counts as changed.
 */
function matchesPatterns(path: string, matchers: readonly picomatch.Matcher[]): boolean {
  const normalized = path.replaceAll('\\', '/');
  let passed = false;
  for (const matcher of matchers) {
    const negated = (matcher as StatefulMatcher).state.negated;
    if (!passed) {
      if (!negated && matcher(normalized)) passed = true;
    } else if (negated && !matcher(normalized)) {
      passed = false;
    }
  }
  return passed;
}
