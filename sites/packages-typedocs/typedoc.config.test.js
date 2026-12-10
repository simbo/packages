import { readPackages } from '@simbo/monorepo-utils';
import { expect, test } from 'vitest';

/**
 * The public packages without a TypeScript API, which the documentation leaves
 * out. Every other public package must be a dependency of this site.
 */
const UNDOCUMENTED_PACKAGES = [
  '@simbo/browserslist-config',
  '@simbo/cspell-dictionaries',
  '@simbo/tsconfig',
  'css-reset-and-normalize',
];

const repository = await readPackages({ workingDir: import.meta.dirname });
if (repository?.monorepo !== true) throw new Error(`No monorepo found from ${import.meta.dirname}.`);
const workspaces = repository.packages;
const dependencies = workspaces.find(workspace => workspace.absolutePath === import.meta.dirname)?.packageJson
  .dependencies;
const publicNames = workspaces.filter(workspace => !workspace.private).map(workspace => workspace.name);

test('documents every public package with a TypeScript API', () => {
  const missing = publicNames.filter(
    name => !UNDOCUMENTED_PACKAGES.includes(name) && dependencies?.[name] === undefined,
  );
  expect(missing).toEqual([]);
});

test('leaves out only existing packages that it does not depend on', () => {
  const invalid = UNDOCUMENTED_PACKAGES.filter(
    name => !publicNames.includes(name) || dependencies?.[name] !== undefined,
  );
  expect(invalid).toEqual([]);
});
