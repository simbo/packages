import { join } from 'node:path';

import typescript from 'typescript';

import { parseModule, readFirst } from './files.js';
import type { Problem } from './internal.types.js';
import type { Target } from './target-config-check.types.js';

/**
 * The names of a Vitest configuration, in the order Vitest looks for them.
 */
export const VITEST_CONFIG_FILES = [
  'vitest.config.ts',
  'vitest.config.mts',
  'vitest.config.cts',
  'vitest.config.js',
  'vitest.config.mjs',
  'vitest.config.cjs',
];

/**
 * Checks that the Vitest configuration of a `node` or `universal` package sets
 * the `node` environment explicitly: every `environment` property inside a
 * `test` object, including inline projects, must be `'node'`, and there must
 * be at least one. The environment of `browser` packages is not checked.
 *
 * @param directory - The package directory.
 * @param target - The target of the package.
 * @returns The problems found.
 * @throws {TargetConfigFileError} If the configuration has syntax errors.
 */
export async function checkVitestConfig(directory: string, target: Target): Promise<Problem[]> {
  if (target === 'browser') return [];
  const config = await readFirst(directory, VITEST_CONFIG_FILES);
  if (!config) return [];
  const environments = findTestEnvironments(parseModule(join(directory, config.file), config.text));
  return environments.length > 0 && environments.every(environment => environment === 'node')
    ? []
    : [{ file: config.file, rule: 'vitest', message: `must set \`environment: 'node'\` for the ${target} target` }];
}

/**
 * Finds the values of all `environment` properties inside `test` objects.
 *
 * @param source - The module.
 * @returns The values; `undefined` for a value that is not a string literal.
 */
function findTestEnvironments(source: typescript.SourceFile): (string | undefined)[] {
  const environments: (string | undefined)[] = [];
  const visit = (node: typescript.Node, inTest: boolean): void => {
    if (typescript.isPropertyAssignment(node)) {
      const name = getPropertyName(node.name);
      if (inTest && name === 'environment') {
        environments.push(typescript.isStringLiteralLike(node.initializer) ? node.initializer.text : undefined);
      }
      typescript.forEachChild(node, child => {
        visit(child, inTest || name === 'test');
      });
      return;
    }
    typescript.forEachChild(node, child => {
      visit(child, inTest);
    });
  };
  visit(source, false);
  return environments;
}

/**
 * Reads the name of a property.
 *
 * @param name - The property name node.
 * @returns The name, or `undefined` for a computed name.
 */
function getPropertyName(name: typescript.PropertyName): string | undefined {
  return typescript.isIdentifier(name) || typescript.isStringLiteralLike(name) ? name.text : undefined;
}
