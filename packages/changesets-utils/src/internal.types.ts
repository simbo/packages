import type { Config, NewChangeset, Packages, PreState } from '@changesets/types';
import type { GitRepositoryOptions } from '@simbo/git-repository';
import type { Matcher } from 'picomatch';

import type { ChangesetProblem, ReleasePlan } from './changesets-utils.types.js';

/**
 * A pre mode state, migrated to the format of Changesets 3 in memory.
 */
export interface PreModeState {
  /**
   * The pre mode state without the fields of Changesets 2.
   */
  state: PreState;

  /**
   * The Changesets IDs that a pre mode state of Changesets 2 lists as consumed
   * by earlier pre releases. Changesets would move them to `.changeset/pre/`.
   */
  earlierIds: string[];
}

/**
 * The workspace of a repository as Changesets sees it.
 */
export interface Workspace {
  /**
   * The packages and the root directory.
   */
  packages: Packages;

  /**
   * The configuration, or `undefined` if it is invalid.
   */
  config: Config | undefined;

  /**
   * The pre mode state, or `undefined` outside pre mode or if it is invalid.
   */
  preState: PreState | undefined;

  /**
   * The Changesets IDs that a pre mode state of Changesets 2 lists as consumed
   * by earlier pre releases; empty otherwise.
   */
  earlierPreIds: string[];

  /**
   * The problems of the configuration and the pre mode state.
   */
  problems: ChangesetProblem[];
}

/**
 * The changesets of a repository, with the problems of invalid ones.
 */
export interface AllChangesets {
  /**
   * The valid changesets.
   */
  changesets: NewChangeset[];

  /**
   * The problems of invalid changesets.
   */
  problems: ChangesetProblem[];
}

/**
 * A release plan without its root, with the problems of the changesets it
 * leaves out.
 */
export interface BuiltReleasePlan extends Omit<ReleasePlan, 'rootDir'> {
  /**
   * The changesets that Changesets can plan, including those of pre releases
   * that the plan leaves out; empty if the plan failed as a whole.
   */
  plannable: NewChangeset[];

  /**
   * The problems of changesets that Changesets cannot plan.
   */
  problems: ChangesetProblem[];
}

/**
 * A picomatch matcher with the state that tells whether its pattern is negated.
 */
export type StatefulMatcher = Matcher & { state: { negated: boolean } };

/**
 * Environment variables for Git commands, merged over `process.env`; a
 * variable set to `undefined` is removed.
 */
export type GitEnv = GitRepositoryOptions['env'];
