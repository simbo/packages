import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createPnpmProject, type PnpmProject } from '../tests/pnpm-project.js';

import { PnpmError } from './pnpm-error.js';
import { pnpmLicensesList } from './pnpm-licenses-list.js';

/**
 * Lists the licenses as `name@version license`, sorted.
 *
 * @param report - The report.
 * @returns The lines.
 */
function lines(report: Awaited<ReturnType<typeof pnpmLicensesList>>): string[] {
  return Object.values(report)
    .flat()
    .flatMap(({ name, versions, license }) => versions.map(version => `${name}@${version} ${license}`))
    .toSorted((a, b) => a.localeCompare(b));
}

describe('pnpmLicensesList()', () => {
  let project: PnpmProject;

  beforeAll(async () => {
    project = await createPnpmProject();
    await project.write('pnpm-workspace.yaml', 'packages:\n  - packages/*\n');
    await project.write('package.json', { name: 'root', version: '0.0.0', private: true });
    await project.write('packages/app/package.json', {
      name: 'app',
      version: '1.0.0',
      dependencies: {
        either: 'file:../../deps/either',
        'with-exception': 'file:../../deps/with-exception',
        lib: 'workspace:*',
      },
      devDependencies: { 'dev-tool': 'file:../../deps/dev-tool' },
    });
    await project.write('packages/lib/package.json', {
      name: 'lib',
      version: '1.0.0',
      license: 'MIT',
      dependencies: { custom: 'file:../../deps/custom' },
    });
    await project.write('deps/either/package.json', { name: 'either', version: '1.0.0', license: '(MIT OR CC0-1.0)' });
    await project.write('deps/with-exception/package.json', {
      name: 'with-exception',
      version: '2.0.0',
      license: 'GPL-2.0-only WITH Classpath-exception-2.0',
    });
    await project.write('deps/dev-tool/package.json', { name: 'dev-tool', version: '1.0.0', license: 'GPL-3.0-only' });
    await project.write('deps/custom/package.json', {
      name: 'custom',
      version: '1.0.0',
      license: 'SEE LICENSE IN LICENSE.md',
    });
    await project.install();
  });

  afterAll(async () => {
    await project.cleanup();
  });

  it('lists the production dependencies of the filtered workspaces, without workspace packages', async () => {
    const report = await pnpmLicensesList({ cwd: project.root, filters: ['./packages/app'] });

    expect(lines(report)).toEqual([
      'either@file:deps/either (MIT OR CC0-1.0)',
      'with-exception@file:deps/with-exception GPL-2.0-only WITH Classpath-exception-2.0',
    ]);
  });

  it('combines several filters', async () => {
    const report = await pnpmLicensesList({ cwd: project.root, filters: ['app', 'lib'] });

    expect(lines(report)).toEqual([
      'custom@file:deps/custom SEE LICENSE IN LICENSE.md',
      'either@file:deps/either (MIT OR CC0-1.0)',
      'with-exception@file:deps/with-exception GPL-2.0-only WITH Classpath-exception-2.0',
    ]);
  });

  it('lists development dependencies too if not only production ones are requested', async () => {
    const report = await pnpmLicensesList({ cwd: project.root, filters: ['app'], prod: false });

    expect(lines(report)).toContain('dev-tool@file:deps/dev-tool GPL-3.0-only');
  });

  it('lists the dependencies of a project without workspaces', async () => {
    const single = await createPnpmProject();
    await single.write('package.json', { name: 'single', version: '0.0.0', dependencies: { a: 'file:./deps/a' } });
    await single.write('deps/a/package.json', { name: 'a', version: '1.0.0', license: 'ISC' });
    await single.install();

    expect(lines(await pnpmLicensesList({ cwd: single.root }))).toEqual(['a@file:deps/a ISC']);
    await single.cleanup();
  });

  it('fails for filters that match no workspace', async () => {
    const promise = pnpmLicensesList({ cwd: project.root, filters: ['app', './nope', 'missing'] });

    await expect(promise).rejects.toThrow(PnpmError);
    await expect(promise).rejects.toThrow('No workspace matches the filters: ./nope, missing');
  });

  it('accepts exclusions of existing workspaces and fails for exclusions that match none', async () => {
    const report = await pnpmLicensesList({ cwd: project.root, filters: ['./packages/*', '!lib'] });

    expect(lines(report)).not.toContain('custom@file:deps/custom SEE LICENSE IN LICENSE.md');
    await expect(
      pnpmLicensesList({ cwd: project.root, filters: ['./packages/*', '!./packages/libs'] }),
    ).rejects.toThrow('No workspace matches the filters: !./packages/libs');
  });

  it('fails if pnpm fails', async () => {
    const broken = await createPnpmProject();
    await broken.write('package.json', '{');

    const promise = pnpmLicensesList({ cwd: broken.root });

    await expect(promise).rejects.toMatchObject({
      name: 'PnpmError',
      exitCode: 1,
      args: ['licenses', 'list', '--json', '--prod'],
    });
    const { message } = (await promise.catch((error: unknown) => error)) as PnpmError;
    await broken.cleanup();

    expect(message).toMatch(/^pnpm licenses list --json --prod failed \(exit code 1\)\n/);
    // pnpm wraps its message to the terminal width with frame characters.
    expect(message.replaceAll(/[\s│]+/g, ' ')).toContain('EOF while parsing');
  });

  it('fails if pnpm cannot be started in the working directory', async () => {
    await expect(pnpmLicensesList({ cwd: `${project.root}/missing` })).rejects.toMatchObject({
      name: 'PnpmError',
      exitCode: undefined,
      message: expect.stringMatching(/^pnpm licenses list --json --prod failed \(.*ENOENT/) as string,
    });
  });
});
