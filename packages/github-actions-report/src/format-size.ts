/**
 * The units of file sizes, in steps of 1024 bytes.
 */
const SIZE_UNITS = ['B', 'KiB', 'MiB', 'GiB', 'TiB'] as const;

/**
 * Bytes per step between two units.
 */
const UNIT_STEP = 1024;

/**
 * Formats a file size with binary units, such as `512 B`, `3.5 KiB`, or
 * `1.2 MiB`.
 *
 * Bytes are shown as they are; larger sizes are rounded to one decimal place,
 * in the largest unit that keeps the value below 1024, up to TiB.
 *
 * @param bytes - The size in bytes; a non-negative integer.
 * @returns The formatted size.
 * @throws {RangeError} if `bytes` is not a non-negative integer.
 */
export function formatSize(bytes: number): string {
  if (!Number.isSafeInteger(bytes) || bytes < 0) {
    throw new RangeError(`The size must be a non-negative integer of bytes, got ${bytes}.`);
  }
  if (bytes < UNIT_STEP) {
    return `${bytes} ${SIZE_UNITS[0]}`;
  }
  let value = bytes;
  let unit = 0;
  // Rounding may reach 1024, such as 1023.96 KiB, which is shown as 1.0 MiB.
  while (unit < SIZE_UNITS.length - 1 && Number(value.toFixed(1)) >= UNIT_STEP) {
    value /= UNIT_STEP;
    unit++;
  }
  return `${value.toFixed(1)} ${SIZE_UNITS[unit]}`;
}
