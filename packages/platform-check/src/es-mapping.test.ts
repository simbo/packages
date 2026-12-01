import { describe, expect, it } from 'vitest';

import { loadCompatData } from './compat-data.js';
import { LIB_FEATURES } from './es-mapping.js';
import { getUnknownKeys, getUnmapped } from './expected-targets.js';
import { getTypeScriptEsLibs, getTypeScriptTargets } from './typescript-libs.js';

describe('ES mapping', () => {
  it('uses keys that browser-compat-data and web-features know', async () => {
    const compatData = await loadCompatData(new Date());

    expect(getUnknownKeys(compatData)).toEqual([]);
  });

  it('maps only sub-libs that the installed TypeScript knows', async () => {
    const esLibs = await getTypeScriptEsLibs();

    expect(Object.keys(LIB_FEATURES).filter(lib => !esLibs.includes(lib))).toEqual([]);
  });

  it('covers the sub-libs and targets of the installed TypeScript', async () => {
    expect(getUnmapped(await getTypeScriptEsLibs(), getTypeScriptTargets())).toEqual({ libs: [], targets: [] });
  });
});
