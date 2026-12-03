import type { PackageJson } from 'type-fest';

/**
 * Returns the file name that `npm pack` and `pnpm pack` give the archive of a
 * package version.
 *
 * The rule of both tools: a scope loses its `@` and its `/` becomes `-`, then
 * the version and `.tgz` follow. `@scope/name` at `1.2.3` becomes
 * `scope-name-1.2.3.tgz`, `name` at `1.2.3` becomes `name-1.2.3.tgz`. Name and
 * version are used as given; npm name rules and SemVer are not checked.
 *
 * @param manifest - The package.json object, or any object with `name` and `version`.
 * @returns The archive file name, such as `scope-name-1.2.3.tgz`.
 * @throws {TypeError} If `name` or `version` is not a non-empty string.
 */
export function getPackageArchiveName(manifest: Pick<PackageJson, 'name' | 'version'>): string {
  const { name, version } = manifest;
  if (typeof name !== 'string' || name === '') {
    throw new TypeError('Cannot name the package archive: "name" must be a non-empty string.');
  }
  if (typeof version !== 'string' || version === '') {
    throw new TypeError('Cannot name the package archive: "version" must be a non-empty string.');
  }
  const base = name.startsWith('@') ? name.slice(1).replace('/', '-') : name;
  return `${base}-${version}.tgz`;
}
