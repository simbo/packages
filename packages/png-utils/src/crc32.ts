/**
 * The reversed generator polynomial of the CRC-32 that PNG uses.
 */
const POLYNOMIAL = 0xed_b8_83_20;

/**
 * The initial value and the final XOR of the CRC.
 */
const ALL_ONES = 0xff_ff_ff_ff;

/**
 * The bits of a byte.
 */
const BYTE_BITS = 8;

/**
 * The mask of the lowest byte.
 */
const BYTE_MASK = 0xff;

/**
 * The lookup table of the CRC, one entry per byte value.
 */
const TABLE = Uint32Array.from({ length: BYTE_MASK + 1 }, (_, byte) => {
  let value = byte;
  for (let bit = 0; bit < BYTE_BITS; bit++) value = value & 1 ? POLYNOMIAL ^ (value >>> 1) : value >>> 1;
  return value;
});

/**
 * Computes the CRC-32 of bytes, as PNG chunks store it.
 *
 * @param bytes - The bytes.
 * @returns The checksum as an unsigned 32-bit integer.
 */
export function crc32(bytes: Uint8Array): number {
  let crc = ALL_ONES;
  for (const byte of bytes) crc = TABLE[(crc ^ byte) & BYTE_MASK] ^ (crc >>> BYTE_BITS);
  return (crc ^ ALL_ONES) >>> 0;
}
