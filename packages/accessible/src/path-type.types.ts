/**
 * The type of a file system entry, as reported by `lstat`.
 */
export type PathType = 'file' | 'directory' | 'symlink' | 'fifo' | 'socket' | 'block-device' | 'character-device';
