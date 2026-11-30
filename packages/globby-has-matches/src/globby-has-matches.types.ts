import type { Options as GlobbyOptions } from 'globby';

/**
 * A function that decides whether a found path counts as a match.
 */
export type MatcherFunction = (path: string) => boolean | Promise<boolean>;

/**
 * Options for `globbyHasMatches()`: the globby options and an optional matcher.
 */
export interface Options extends GlobbyOptions {
  /**
   * Filters the found paths. Without it, any found path is a match.
   */
  matcher?: MatcherFunction;
}
