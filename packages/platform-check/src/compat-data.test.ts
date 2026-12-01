import type { CompatData as BrowserCompatData } from '@mdn/browser-compat-data';
import { describe, expect, it } from 'vitest';

import { createCompatData, loadCompatData } from './compat-data.js';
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
    status: { by_compat_key: { 'javascript.builtins.Plain': { baseline: 'high' } } },
  },
  newly: {
    kind: 'feature',
    status: {
      by_compat_key: {
        'javascript.builtins.Ranged': { baseline: 'low' },
        'javascript.builtins.Flagged': { baseline: false },
      },
    },
  },
  moved: { kind: 'moved' },
};

describe('createCompatData()', () => {
  const compatData = createCompatData(BROWSER_COMPAT_DATA, FEATURES);

  it('reports Baseline Widely Available features', () => {
    expect(compatData.isWidelyAvailable('javascript.builtins.Plain')).toBe(true);
    expect(compatData.isWidelyAvailable('javascript.builtins.Ranged')).toBe(false);
    expect(compatData.isWidelyAvailable('javascript.builtins.Flagged')).toBe(false);
  });

  it('fails for keys without a Baseline status', () => {
    expect(() => compatData.isWidelyAvailable('javascript.builtins.Removed')).toThrow(
      'web-features has no Baseline status for: javascript.builtins.Removed',
    );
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

  it('uses any statement that supports the version', () => {
    expect(compatData.isSupportedByNode('javascript.builtins.Readded', '20.1.0')).toBe(true);
    expect(compatData.isSupportedByNode('javascript.builtins.Readded', '18.20.0')).toBe(false);
  });

  it('fails for unknown keys', () => {
    expect(() => compatData.isSupportedByNode('javascript.builtins.Unknown', '24.0.0')).toThrow(
      'Unknown browser-compat-data key: javascript.builtins.Unknown',
    );
  });
});

describe('loadCompatData()', () => {
  it('loads the installed data', async () => {
    const compatData = await loadCompatData();

    expect(compatData.isWidelyAvailable('javascript.builtins.Array.at')).toBe(true);
    expect(compatData.isSupportedByNode('javascript.builtins.Array.at', '16.6.0')).toBe(true);
    expect(compatData.isSupportedByNode('javascript.builtins.Array.at', '16.5.0')).toBe(false);
  });
});
