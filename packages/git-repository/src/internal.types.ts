import type { Buffer } from 'node:buffer';

/**
 * An entry of `git ls-tree`.
 */
export interface TreeEntry {
  /**
   * The object type, such as `blob`, `tree` or `commit`.
   */
  type: string;

  /**
   * The object name.
   */
  object: string;

  /**
   * The path, decoded as UTF-8.
   */
  path: string;
}

/**
 * A deleted file from the output of `git log --raw`, with its path as raw
 * bytes so that paths can be compared as Git sorts them.
 */
export interface RawDeletedFile {
  /**
   * The path as raw bytes.
   */
  path: Buffer;

  /**
   * The object name of the blob before the deletion.
   */
  object: string;
}
