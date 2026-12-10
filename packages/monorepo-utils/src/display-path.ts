/**
 * Formats a path relative to the root for display: the root itself, whose
 * relative path is an empty string, is shown as `.`.
 *
 * @param relativePath - The path relative to the root, such as `relativePath` of `PackagePath` or `WorkspaceMetadata`.
 * @returns The path for display.
 */
export function displayPath(relativePath: string): string {
  return relativePath === '' ? '.' : relativePath;
}
