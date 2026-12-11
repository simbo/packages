/**
 * Matches a full SHA-1 commit SHA in lowercase, as GitHub sends it.
 */
const COMMIT_SHA_PATTERN = /^[0-9a-f]{40}$/;

/**
 * Matches the SHA GitHub sends for a commit that does not exist.
 */
const ZERO_SHA_PATTERN = /^0{40}$/;

/**
 * Checks if a value is a full commit SHA, as GitHub sends it in event
 * payloads: 40 lowercase hexadecimal characters.
 *
 * The zero SHA counts as a commit SHA; check it with `isZeroSha()`.
 *
 * @param value - The value.
 * @returns `true` if the value is a full commit SHA.
 */
export function isCommitSha(value: unknown): value is string {
  return typeof value === 'string' && COMMIT_SHA_PATTERN.test(value);
}

/**
 * Checks if a value is the zero SHA, which GitHub sends for a commit that does
 * not exist, such as the previous commit of a new branch or the new commit of a
 * deleted branch.
 *
 * @param value - The value.
 * @returns `true` if the value consists of 40 zeros.
 */
export function isZeroSha(value: unknown): boolean {
  return typeof value === 'string' && ZERO_SHA_PATTERN.test(value);
}
