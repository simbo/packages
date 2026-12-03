/**
 * Checks whether a repository name is `.` or `..`, which GitHub does not allow.
 *
 * @param name - The name.
 * @returns Whether the name is `.` or `..`.
 */
export function isDotName(name: string): boolean {
  return name === '.' || name === '..';
}
