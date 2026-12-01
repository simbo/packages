import { describe, expect, it } from 'vitest';

import { loadCompatData } from './compat-data.js';
import { JSON_MODULES_FEATURES, LIB_FEATURES, SYNTAX_FEATURES } from './es-mapping.js';
import { getUnmapped } from './expected-targets.js';
import { getTypeScriptEsLibs, getTypeScriptTargets } from './typescript-libs.js';

const KEYS = [
  ...Object.values(LIB_FEATURES).flat(),
  ...Object.values(SYNTAX_FEATURES).flat(),
  ...JSON_MODULES_FEATURES,
].filter(key => key !== undefined);

describe('ES mapping', () => {
  it('uses keys that browser-compat-data and web-features know', async () => {
    const compatData = await loadCompatData();

    for (const key of KEYS) {
      expect(() => compatData.isWidelyAvailable(key), key).not.toThrow();
      expect(() => compatData.isSupportedByNode(key, '24.0.0'), key).not.toThrow();
    }
  });

  it('maps only sub-libs that the installed TypeScript knows', async () => {
    const esLibs = await getTypeScriptEsLibs();

    expect(Object.keys(LIB_FEATURES).filter(lib => !esLibs.includes(lib))).toEqual([]);
  });

  it('covers the sub-libs and targets of the installed TypeScript', async () => {
    expect(getUnmapped(await getTypeScriptEsLibs(), getTypeScriptTargets())).toEqual({ libs: [], targets: [] });
  });
});
