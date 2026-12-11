import { GIT_REFS_HEADS_PREFIX, GIT_REFS_TAGS_PREFIX } from './git-refs-constants.js';
import type { RefNameOptions, RefNameProblem, RefNameProblemReason } from './git-refs.types.js';

/**
 * Characters that Git does not allow in ref names.
 */
// eslint-disable-next-line no-control-regex
const FORBIDDEN_CHARACTER = /[\u{0}-\u{20}\u{7F}~^:?*[\\]/u;

/**
 * Checks a ref name by the rules of `git check-ref-format` and returns the
 * first problem.
 *
 * Without options, the name is a full ref name such as `refs/tags/v1.2.3`,
 * which must contain a `/`. With `allowOneLevel`, names like `HEAD` are
 * accepted. With `branch`, the name is a short branch name such as `main`; with
 * `tag`, a short tag name such as `v1.2.3`.
 *
 * @param name - The ref name.
 * @param options - Options like those of `git check-ref-format`.
 * @returns The first problem, or `undefined` if Git allows the name.
 * @throws {TypeError} If both `branch` and `tag` are set.
 */
export function findRefNameProblem(name: string, options: RefNameOptions = {}): RefNameProblem | undefined {
  // The types do not allow both, but JavaScript callers may pass them.
  const { branch, tag }: { branch?: boolean; tag?: boolean } = options;
  if (branch === true && tag === true) {
    throw new TypeError('The options "branch" and "tag" cannot be combined.');
  }
  const prefix = getShortNamePrefix(options);
  if (prefix !== undefined) {
    return findShortNameProblem(name) ?? findRefNameProblem(`${prefix}${name}`, { allowOneLevel: false });
  }
  const forbidden = FORBIDDEN_CHARACTER.exec(name)?.[0];
  const components = name.split('/');
  const checks: [boolean, RefNameProblemReason, string][] = [
    [name === '', 'empty', 'is empty'],
    [name === '@', 'at-sign', 'is "@"'],
    [forbidden !== undefined, 'forbidden-character', `contains ${JSON.stringify(forbidden)}`],
    [name.includes('..'), 'double-dot', 'contains ".."'],
    [name.includes('@{'), 'at-brace', 'contains "@{"'],
    [name.startsWith('/'), 'leading-slash', 'starts with "/"'],
    [name.endsWith('/'), 'trailing-slash', 'ends with "/"'],
    [name.includes('//'), 'double-slash', 'contains "//"'],
    [name.endsWith('.'), 'trailing-dot', 'ends with "."'],
    [
      components.some(component => component.startsWith('.')),
      'component-leading-dot',
      'has a path component that starts with "."',
    ],
    [
      components.some(component => component.endsWith('.lock')),
      'component-lock-suffix',
      'has a path component that ends with ".lock"',
    ],
    [options.allowOneLevel !== true && !name.includes('/'), 'one-level', 'has no "/"'],
  ];
  const problem = checks.find(([failed]) => failed);
  return problem === undefined ? undefined : { reason: problem[1], message: problem[2] };
}

/**
 * Returns the prefix that a short branch or tag name is checked with.
 *
 * @param options - The options.
 * @returns The prefix, or `undefined` for a full ref name.
 */
function getShortNamePrefix(options: RefNameOptions): string | undefined {
  if (options.branch === true) return GIT_REFS_HEADS_PREFIX;
  if (options.tag === true) return GIT_REFS_TAGS_PREFIX;
  return undefined;
}

/**
 * Checks the rules that only apply to short branch and tag names.
 *
 * @param name - The branch or tag name.
 * @returns The problem, or `undefined`.
 */
function findShortNameProblem(name: string): RefNameProblem | undefined {
  if (name === '') return { reason: 'empty', message: 'is empty' };
  if (name.startsWith('-')) return { reason: 'leading-dash', message: 'starts with "-"' };
  if (name === 'HEAD') return { reason: 'head', message: 'is "HEAD"' };
  return undefined;
}
