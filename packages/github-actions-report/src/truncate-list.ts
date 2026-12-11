/**
 * Joins items into a short list that shows at most a number of items and
 * counts the rest, such as `a.ts, b.ts, and 3 more`.
 *
 * The items are joined as they are; escape them first for HTML.
 *
 * @param items - The items.
 * @param max - The maximum number of items to show; a positive integer.
 * @returns The list, or an empty string without items.
 * @throws {RangeError} if `max` is not a positive integer.
 */
export function truncateList(items: string[], max: number): string {
  if (!Number.isSafeInteger(max) || max < 1) {
    throw new RangeError(`The maximum number of items must be a positive integer, got ${max}.`);
  }
  const shown = items.slice(0, max).join(', ');
  const more = items.length - max;
  return more > 0 ? `${shown}, and ${more} more` : shown;
}
