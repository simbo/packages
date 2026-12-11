import type { PlatformSelection } from './github-actions-tool-install.types.js';
import { UnsupportedPlatformError } from './unsupported-platform-error.js';

/**
 * Selects the entry of a platform table for a runner.
 *
 * The keys of the table combine the Node.js names of the operating system and
 * the CPU architecture, such as `linux_x64` or `darwin_arm64`. Names that a
 * tool uses in its release files, such as `amd64` or `macOS`, belong in the
 * values.
 *
 * @template T - The type of the table values.
 * @param table - The entries by `<platform>_<arch>`.
 * @param platform - The operating system, like `process.platform`.
 * @param arch - The CPU architecture, like `process.arch`.
 * @returns The key and the value of the matching entry.
 * @throws {UnsupportedPlatformError} if the table has no entry for the runner.
 */
export function selectPlatform<T>(
  table: Readonly<Record<string, T>>,
  platform: string,
  arch: string,
): PlatformSelection<T> {
  const key = `${platform}_${arch}`;
  if (!Object.hasOwn(table, key)) {
    throw new UnsupportedPlatformError({ key, supported: Object.keys(table) });
  }
  return { key, value: table[key] };
}
