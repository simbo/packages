import {
  GIT_REFS_HEADS_PREFIX,
  GIT_REFS_PREFIX,
  GIT_REFS_PULL_PREFIX,
  GIT_REFS_REMOTES_PREFIX,
  GIT_REFS_TAGS_PREFIX,
} from './git-refs-constants.js';
import type { ParsedRef, RefType } from './git-refs.types.js';

/**
 * The prefixes of the ref types, most specific first.
 */
const PREFIXES: readonly [RefType, string][] = [
  ['branch', GIT_REFS_HEADS_PREFIX],
  ['tag', GIT_REFS_TAGS_PREFIX],
  ['remote', GIT_REFS_REMOTES_PREFIX],
  ['pull', GIT_REFS_PULL_PREFIX],
  ['other', GIT_REFS_PREFIX],
];

/**
 * Splits a full ref into its type and the name below its prefix, such as
 * `refs/tags/v1.2.3` into the type `tag` and the name `v1.2.3`.
 *
 * The ref is not validated; use `findRefNameProblem()` for that.
 *
 * @param ref - The full ref, such as `refs/heads/main`.
 * @returns The parsed ref, or `undefined` if the ref does not start with `refs/` or has no name below its prefix.
 */
export function parseRef(ref: string): ParsedRef | undefined {
  const match = PREFIXES.find(([, prefix]) => ref.startsWith(prefix));
  const name = match === undefined ? '' : ref.slice(match[1].length);
  return match === undefined || name === '' ? undefined : { ref, type: match[0], name };
}
