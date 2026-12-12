import { getInput } from '@actions/core';

/**
 * Parses a multi-line input into a list, one value per line.
 *
 * Each line is trimmed, and empty lines are dropped. Lines end with `\n`,
 * `\r\n`, or `\r`. Unlike `core.getMultilineInput`, which drops only lines
 * that are empty before trimming, a line of only whitespace is dropped as well.
 *
 * @param name - The name of the input.
 * @returns The values, in the order of the lines; an empty array if the input
 * is empty or not set.
 */
export function parseList(name: string): string[] {
  return getInput(name)
    .split(/\r\n|\r|\n/)
    .map(line => line.trim())
    .filter(Boolean);
}
