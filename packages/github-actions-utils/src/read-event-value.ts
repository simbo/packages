import type { EventPathSegment } from './github-actions-utils.types.js';

/**
 * Matches an index of an array.
 */
const INDEX_PATTERN = /^\d+$/;

/**
 * Reads a nested value from an event payload, safely for any structure.
 *
 * Each segment of the path is an own key of an object or an index of an array.
 * Inherited properties, such as `constructor`, and other properties of arrays,
 * such as `length`, are not read.
 *
 * @param payload - The event payload, or any value in it.
 * @param path - The keys and indexes that lead to the value.
 * @returns The value, or `undefined` if the path leads through a value that is
 * not an object or an array, or to a key that does not exist.
 */
export function readEventValue(payload: unknown, ...path: EventPathSegment[]): unknown {
  let value = payload;
  for (const segment of path) {
    if (typeof value !== 'object' || value === null || !Object.hasOwn(value, segment)) return undefined;
    // Arrays have own properties besides their entries, such as `length`.
    if (Array.isArray(value) && !INDEX_PATTERN.test(String(segment))) return undefined;
    value = (value as Record<EventPathSegment, unknown>)[segment];
  }
  return value;
}

/**
 * Reads a nested string from an event payload, safely for any structure.
 *
 * @param payload - The event payload, or any value in it.
 * @param path - The keys and indexes that lead to the value.
 * @returns The string, or an empty string if the value does not exist or is not
 * a string.
 */
export function readEventString(payload: unknown, ...path: EventPathSegment[]): string {
  const value = readEventValue(payload, ...path);
  return typeof value === 'string' ? value : '';
}
