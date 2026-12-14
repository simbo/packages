/**
 * The type of a file system entry, as reported by `lstat`
 * or mapped from `fs.Stats` by `getStatsType()`.
 *
 * `'unknown'` stands for a type that Node.js cannot name, such as a whiteout on
 * macOS.
 */
export type PathType =
  'file' | 'directory' | 'symlink' | 'fifo' | 'socket' | 'block-device' | 'character-device' | 'unknown';
