import { getInput } from '@actions/core';

/**
 * Parses an input that must be one of the given options.
 *
 * The comparison is case-insensitive and returns the option as listed in
 * `options`. An exact match wins over matches in a different case. Surrounding
 * whitespace is ignored.
 *
 * @param name - The name of the input.
 * @param options - The allowed options.
 * @param defaultValue - The option to return if the input is empty or not set.
 * @returns The parsed option, as listed in `options`.
 * @throws {Error} if the input is set to a value that matches none or, only in
 * a different case, more than one of the options.
 */
export function parseOption<T extends string>(name: string, options: readonly T[], defaultValue: T): T {
  const value = getInput(name);
  if (value === '') {
    return defaultValue;
  }
  const exactMatch = options.find(candidate => candidate === value);
  if (exactMatch !== undefined) {
    return exactMatch;
  }
  const normalizedValue = value.toLowerCase();
  const matches = options.filter(candidate => candidate.toLowerCase() === normalizedValue);
  if (matches.length === 0) {
    throw new Error(`Invalid input "${name}": "${value}" (expected one of: ${options.join(', ')}; case-insensitive).`);
  }
  if (matches.length > 1) {
    throw new Error(`Invalid input "${name}": "${value}" (matches more than one of: ${matches.join(', ')}).`);
  }
  return matches[0];
}
