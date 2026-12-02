import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createFixture, type Fixture } from '../tests/fixture.js';

import {
  expandEsLibs,
  formatTarget,
  getTypeScriptEsLibs,
  getTypeScriptTargets,
  readConfiguredTargets,
  readTsconfig,
} from './typescript-libs.js';

describe('expandEsLibs()', () => {
  it('expands a version into its sub-libs and those of older versions', async () => {
    const libs = await expandEsLibs(['ES2024']);

    expect(libs).toContain('es5');
    expect(libs).toContain('es2015.core');
    expect(libs).toContain('es2024.promise');
    expect(libs).not.toContain('es2024');
    expect(libs).not.toContain('es2025.promise');
  });

  it('accepts sub-libs in any case', async () => {
    await expect(expandEsLibs(['ES2024.Promise'])).resolves.toEqual(['es2024.promise']);
  });

  it('ignores libs other than ECMAScript', async () => {
    await expect(expandEsLibs(['WebWorker.ImportScripts'])).resolves.toEqual([]);
  });

  it('keeps esnext sub-libs', async () => {
    expect((await expandEsLibs(['ESNext'])).some(lib => lib.startsWith('esnext.'))).toBe(true);
  });

  it('returns sorted sub-libs', async () => {
    const libs = await expandEsLibs(['ES2025']);

    expect(libs).toEqual(libs.toSorted((a, b) => a.localeCompare(b)));
  });
});

describe('getTypeScriptEsLibs()', () => {
  it('lists the sub-libs without esnext', async () => {
    const libs = await getTypeScriptEsLibs();

    expect(libs).toContain('es2025.iterator');
    expect(libs.some(lib => lib.startsWith('esnext'))).toBe(false);
  });
});

describe('getTypeScriptTargets()', () => {
  it('lists the versions from ES2015 on', () => {
    const targets = getTypeScriptTargets();

    expect(targets[0]).toBe(2015);
    expect(targets).toContain(2025);
  });
});

describe('formatTarget()', () => {
  it('formats years as ECMAScript versions', () => {
    expect(formatTarget(2024)).toBe('ES2024');
    expect(formatTarget(2009)).toBe('ES5');
    expect(formatTarget(Infinity)).toBe('ESNext');
  });
});

describe('readConfiguredTargets()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  it('reads the settings through extends', async () => {
    await fixture.write('base.json', {
      compilerOptions: { target: 'ES2024', lib: ['ES2023', 'ES2024.Promise', 'DOM'], resolveJsonModule: true },
    });
    await fixture.write('tsconfig.json', { extends: './base.json', compilerOptions: { target: 'ES2025' } });

    const targets = await readConfiguredTargets(`${fixture.root}/tsconfig.json`, fixture.root);

    expect(targets).toEqual({
      libs: await expandEsLibs(['ES2023', 'ES2024.Promise']),
      target: 2025,
      resolveJsonModule: true,
    });
  });

  it('resolves package specifiers', async () => {
    const targets = await readConfiguredTargets('@simbo/tsconfig/node', import.meta.dirname);

    expect(targets.libs).toContain('es2025.iterator');
  });

  it('uses the default lib of the target without lib', async () => {
    await fixture.write('tsconfig.json', { compilerOptions: { target: 'ES2022' } });

    const targets = await readConfiguredTargets('./tsconfig.json', fixture.root);

    expect(targets).toEqual({ libs: await expandEsLibs(['ES2022']), target: 2022, resolveJsonModule: false });
  });

  it('uses the default target without target', async () => {
    await fixture.write('tsconfig.json', { compilerOptions: { lib: ['ES5'] } });

    expect((await readConfiguredTargets('./tsconfig.json', fixture.root)).target).toBeGreaterThanOrEqual(2025);
  });

  it('reads ES5 and ESNext targets', async () => {
    await fixture.write('es5.json', { compilerOptions: { target: 'ES5', lib: ['ES5'] } });
    await fixture.write('esnext.json', { compilerOptions: { target: 'ESNext', lib: ['ES5'] } });

    expect((await readConfiguredTargets('./es5.json', fixture.root)).target).toBe(2009);
    expect((await readConfiguredTargets('./esnext.json', fixture.root)).target).toBe(Infinity);
  });

  it('fails for invalid configurations', async () => {
    await expect(readConfiguredTargets('./missing.json', fixture.root)).rejects.toThrow(
      'Invalid TypeScript configuration ./missing.json',
    );
  });
});

describe('readTsconfig()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  it('reads the settings, types and references of a file', async () => {
    await fixture.write('tsconfig.app.json', { compilerOptions: { target: 'ES2024', lib: ['ES2023'] } });
    await fixture.write('tsconfig.node.json', { compilerOptions: { types: ['node'] }, include: ['vite.config.ts'] });
    await fixture.write('tsconfig.json', {
      files: [],
      references: [{ path: './tsconfig.app.json' }, { path: './tsconfig.node.json' }],
    });

    const solution = await readTsconfig(`${fixture.root}/tsconfig.json`);
    const app = await readTsconfig(`${fixture.root}/tsconfig.app.json`);
    const node = await readTsconfig(`${fixture.root}/tsconfig.node.json`);

    expect(solution).toMatchObject({
      solution: true,
      references: [`${fixture.root}/tsconfig.app.json`, `${fixture.root}/tsconfig.node.json`],
    });
    expect(app).toEqual({
      targets: { libs: await expandEsLibs(['ES2023']), target: 2024, resolveJsonModule: false },
      references: [],
      types: [],
      solution: false,
    });
    expect(node.types).toEqual(['node']);
  });

  it('fails for invalid files', async () => {
    await fixture.write('tsconfig.json', '{ "compilerOptions": { "target": "ES1999" } }');

    await expect(readTsconfig(`${fixture.root}/tsconfig.json`)).rejects.toThrow('Invalid TypeScript configuration');
  });
});
