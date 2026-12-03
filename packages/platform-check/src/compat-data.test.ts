import type { CompatData as BrowserCompatData } from '@mdn/browser-compat-data';
import { describe, expect, it } from 'vitest';

import { createFixture, linkPackages } from '../tests/fixture.js';

import { createCompatData, loadCompatData } from './compat-data.js';
import { resolveDataDependencies } from './dependencies.js';
import { MissingDependencyError } from './dependency-errors.js';
import type { WebFeatures } from './platform-check.types.js';

const compat = (nodejs: unknown): unknown => ({ __compat: { support: { nodejs } } });

const BROWSER_COMPAT_DATA = {
  javascript: {
    builtins: {
      Plain: compat({ version_added: '20.0.0' }),
      Ranged: compat({ version_added: '≤18' }),
      Flagged: compat({ version_added: '20.0.0', flags: [{ type: 'runtime_flag', name: '--harmony' }] }),
      Removed: compat({ version_added: '18.0.0', version_removed: '19.0.0' }),
      Partial: compat({ version_added: '20.0.0', partial_implementation: true }),
      Preview: compat({ version_added: 'preview' }),
      Unsupported: compat({ version_added: false }),
      Readded: compat([{ version_added: '20.1.0' }, { version_added: '18.20.0', version_removed: '19.0.0' }]),
    },
  },
} as unknown as BrowserCompatData;

const FEATURES: WebFeatures = {
  widely: {
    kind: 'feature',
    status: {
      by_compat_key: {
        'javascript.builtins.Plain': {
          baseline: 'high',
          baseline_low_date: '2022-08-23',
          baseline_high_date: '2025-02-23',
        },
      },
    },
  },
  newly: {
    kind: 'feature',
    status: {
      by_compat_key: {
        'javascript.builtins.Ranged': { baseline: 'low', baseline_low_date: '≤2024-06-11' },
        'javascript.builtins.Flagged': { baseline: false },
      },
    },
  },
  moved: { kind: 'moved' },
};

describe('createCompatData()', () => {
  const compatData = createCompatData(BROWSER_COMPAT_DATA, FEATURES, new Date('2026-12-01'));

  it('reports Baseline Widely Available features', () => {
    expect(compatData.isWidelyAvailable('javascript.builtins.Plain')).toBe(true);
    expect(compatData.isWidelyAvailable('javascript.builtins.Ranged')).toBe(false);
    expect(compatData.isWidelyAvailable('javascript.builtins.Flagged')).toBe(false);
  });

  it('counts Newly Available features as Widely Available 30 months later', () => {
    const later = createCompatData(BROWSER_COMPAT_DATA, FEATURES, new Date('2026-12-11'));

    expect(later.isWidelyAvailable('javascript.builtins.Ranged')).toBe(true);
  });

  it('uses the date of the check for Widely Available features', () => {
    const earlier = createCompatData(BROWSER_COMPAT_DATA, FEATURES, new Date('2025-02-22'));

    expect(earlier.isWidelyAvailable('javascript.builtins.Plain')).toBe(false);
  });

  it('does not count unknown keys as available', () => {
    expect(compatData.isWidelyAvailable('javascript.builtins.Removed')).toBe(false);
    expect(compatData.isSupportedByNode('javascript.builtins.Unknown', '24.0.0')).toBe(false);
  });

  it('knows keys with a Baseline status and Node.js data', () => {
    expect(compatData.isKnown('javascript.builtins.Plain')).toBe(true);
    expect(compatData.isKnown('javascript.builtins.Removed')).toBe(false);
    expect(compatData.isKnown('javascript.builtins.Unknown')).toBe(false);
  });

  it('compares the Node.js version with the version that added a feature', () => {
    expect(compatData.isSupportedByNode('javascript.builtins.Plain', '20.0.0')).toBe(true);
    expect(compatData.isSupportedByNode('javascript.builtins.Plain', '19.9.0')).toBe(false);
    expect(compatData.isSupportedByNode('javascript.builtins.Ranged', '18.0.0')).toBe(true);
  });

  it('does not count flags, removals, partial implementations and previews as support', () => {
    for (const key of ['Flagged', 'Removed', 'Partial', 'Preview', 'Unsupported']) {
      expect(compatData.isSupportedByNode(`javascript.builtins.${key}`, '24.0.0')).toBe(false);
    }
  });

  it('knows keys with Node.js data and checks Node.js support without web-features', () => {
    const nodeOnly = createCompatData(BROWSER_COMPAT_DATA, undefined, new Date('2026-12-01'));

    expect(nodeOnly.isKnown('javascript.builtins.Removed')).toBe(true);
    expect(nodeOnly.isKnown('javascript.builtins.Unknown')).toBe(false);
    expect(nodeOnly.isSupportedByNode('javascript.builtins.Plain', '20.0.0')).toBe(true);
    expect(() => nodeOnly.isWidelyAvailable('javascript.builtins.Plain')).toThrow(
      'Cannot check Baseline availability without web-features',
    );
  });

  it('uses any statement that supports the version', () => {
    expect(compatData.isSupportedByNode('javascript.builtins.Readded', '20.1.0')).toBe(true);
    expect(compatData.isSupportedByNode('javascript.builtins.Readded', '18.20.0')).toBe(false);
  });
});

describe('loadCompatData()', () => {
  it('loads the installed data', async () => {
    const compatData = await loadCompatData(new Date('2026-12-01'));

    expect(compatData.isWidelyAvailable('javascript.builtins.Array.at')).toBe(true);
    expect(compatData.isSupportedByNode('javascript.builtins.Array.at', '16.6.0')).toBe(true);
    expect(compatData.isSupportedByNode('javascript.builtins.Array.at', '16.5.0')).toBe(false);
  });

  it('loads the data of the repository root', async () => {
    const fixture = await createFixture();
    try {
      const context = { source: 'repository', root: fixture.root } as const;
      await expect(resolveDataDependencies(context)).rejects.toThrow(MissingDependencyError);
      await linkPackages(fixture);

      const compatData = await loadCompatData(new Date('2026-12-01'), await resolveDataDependencies(context));

      expect(compatData.isWidelyAvailable('javascript.builtins.Array.at')).toBe(true);
    } finally {
      await fixture.cleanup();
    }
  });
});
