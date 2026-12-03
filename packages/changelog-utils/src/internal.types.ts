import type { ChangelogHeadingLevel } from './changelog-utils.types.js';

/**
 * An ATX heading of a changelog.
 */
export interface ChangelogHeading {
  /**
   * The level of the heading.
   */
  level: ChangelogHeadingLevel;

  /**
   * The heading text without `#`.
   */
  text: string;

  /**
   * The version of a version heading: as written, and normalized for comparison.
   */
  version?: { written: string; value: string };
}

/**
 * A line of a changelog.
 */
export interface ChangelogLine {
  /**
   * The text of the line, without line ending.
   */
  text: string;

  /**
   * Whether the line belongs to a fenced code block, including its fences.
   */
  fenced: boolean;

  /**
   * The heading of the line, if it is an ATX heading outside a fenced code block.
   */
  heading?: ChangelogHeading;
}

/**
 * The named groups of a regular expression match; missing groups are `undefined`.
 */
export type Groups = Record<string, string | undefined>;
