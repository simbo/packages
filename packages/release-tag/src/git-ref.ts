import { ReleaseTagError } from './release-tag-error.js';

/**
 * Characters that Git does not allow in ref names (see `git check-ref-format`).
 */
// eslint-disable-next-line no-control-regex
export const FORBIDDEN_CHARACTER = /[\u{0}-\u{20}\u{7F}~^:?*[\\]/u;

/**
 * Checks a tag name by the rules of `git check-ref-format`, as a one-level
 * name below `refs/tags/`.
 *
 * @param name - The tag name without `refs/tags/`.
 * @returns What makes the name invalid, such as `ends with "/"`, or `undefined` if it is valid.
 */
export function findRefNameProblem(name: string): string | undefined {
  const components = name.split('/');
  const forbidden = FORBIDDEN_CHARACTER.exec(name)?.[0];
  const checks: [boolean, string][] = [
    [forbidden !== undefined, `has ${JSON.stringify(forbidden)}`],
    [name.includes('..'), 'has ".."'],
    [name.includes('@{'), 'has "@{"'],
    [name.startsWith('/'), 'starts with "/"'],
    [name.endsWith('/'), 'ends with "/"'],
    [name.includes('//'), 'has "//"'],
    [name.endsWith('.'), 'ends with "."'],
    [components.some(component => component.startsWith('.')), 'has a path component that starts with "."'],
    [components.some(component => component.endsWith('.lock')), 'has a path component that ends with ".lock"'],
  ];
  return checks.find(([failed]) => failed)?.[1];
}

/**
 * Throws if a tag is no valid Git ref name.
 *
 * @param tag - The tag without `refs/tags/`.
 * @throws {ReleaseTagError} With the reason `invalid-ref` if Git does not allow the tag.
 */
export function assertRefName(tag: string): void {
  const problem = findRefNameProblem(tag);
  if (problem !== undefined) {
    throw new ReleaseTagError(`"${tag}" is no valid Git tag name: it ${problem}.`, { reason: 'invalid-ref', tag });
  }
}
