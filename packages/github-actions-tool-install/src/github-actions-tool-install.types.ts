/**
 * The format of a downloaded release: a gzip-compressed tarball, a ZIP archive,
 * or the binary itself without an archive.
 */
export type ToolArchive = 'tar.gz' | 'zip' | 'none';

/**
 * The options of `installTool()`.
 */
export interface InstallToolOptions {
  /**
   * The name of the tool in the tool cache, such as `gitleaks`.
   */
  name: string;

  /**
   * The pinned version of the tool, such as `8.30.1`.
   */
  version: string;

  /**
   * The URL of the release to download.
   */
  url: string;

  /**
   * The expected SHA-256 checksum of the downloaded file as 64 hexadecimal
   * characters, in any case.
   */
  sha256: string;

  /**
   * The format of the downloaded file.
   */
  archive: ToolArchive;

  /**
   * The relative path of the binary inside the archive, or the file name of
   * the binary for `archive: 'none'`. Defaults to `name`; on Windows runners,
   * pass the full file name, such as `tool.exe`.
   */
  binary?: string;

  /**
   * The CPU architecture under which the tool is cached. Defaults to
   * `process.arch`.
   */
  arch?: string;
}

/**
 * The entry of a platform table that matches a runner.
 *
 * @template T - The type of the table values.
 */
export interface PlatformSelection<T> {
  /**
   * The key of the entry, `<platform>_<arch>`, such as `linux_x64`.
   */
  key: string;

  /**
   * The value of the entry.
   */
  value: T;
}

/**
 * The details of a `ChecksumMismatchError`.
 */
export interface ChecksumMismatchErrorDetails {
  /**
   * The URL of the downloaded file.
   */
  url: string;

  /**
   * The expected checksum in lowercase.
   */
  expected: string;

  /**
   * The actual checksum of the downloaded file in lowercase.
   */
  actual: string;
}

/**
 * The details of an `UnsupportedPlatformError`.
 */
export interface UnsupportedPlatformErrorDetails {
  /**
   * The key that was looked up, `<platform>_<arch>`.
   */
  key: string;

  /**
   * The keys of the table.
   */
  supported: readonly string[];
}
