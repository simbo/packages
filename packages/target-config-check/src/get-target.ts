import type { Target } from './target-config-check.types.js';

/**
 * The targets in the order of their presets and configurations.
 */
export const TARGETS: readonly Target[] = ['node', 'browser', 'universal'];

/**
 * Derives the target of a package from its manifest: a string `engines.node`
 * alone is `node`, a `browserslist` field alone is `browser`, both are
 * `universal`.
 *
 * @param manifest - The parsed `package.json`.
 * @returns The target, or `undefined` if the manifest declares neither environment.
 */
export function getTarget(manifest: Record<string, unknown>): Target | undefined {
  const { engines } = manifest;
  const node =
    typeof engines === 'object' && engines !== null && typeof (engines as Record<string, unknown>).node === 'string';
  const browser = manifest.browserslist !== undefined;
  if (node && browser) return 'universal';
  return node ? 'node' : browser ? 'browser' : undefined;
}
