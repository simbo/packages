import { GIT_REFS_HEADS_PREFIX } from './git-refs-constants.js';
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
 * accepted. With `branch`, the name is a short branch name such as `main`.
 *
 * @param name - The ref name.
 * @param options - Options like those of `git check-ref-format`.
 * @returns The first problem, or `undefined` if Git allows the name.
 */
export function findRefNameProblem(name: string, options: RefNameOptions = {}): RefNameProblem | undefined {
  if (options.branch === true) {
    return findBranchProblem(name) ?? findRefNameProblem(`${GIT_REFS_HEADS_PREFIX}${name}`, { allowOneLevel: false });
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
 * Checks the rules that only apply to short branch names.
 *
 * @param name - The branch name.
 * @returns The problem, or `undefined`.
 */
function findBranchProblem(name: string): RefNameProblem | undefined {
  if (name === '') return { reason: 'empty', message: 'is empty' };
  if (name.startsWith('-')) return { reason: 'leading-dash', message: 'starts with "-"' };
  if (name === 'HEAD') return { reason: 'head', message: 'is "HEAD"' };
  return undefined;
}
