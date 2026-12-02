import { join } from 'node:path';

import typescript from 'typescript';

import { parseModule, readFirst } from './files.js';
import type { Problem } from './internal.types.js';
import type { Target } from './target-config-check.types.js';

/**
 * The names of a Vitest configuration, in the order Vitest looks for them:
 * `vitest.config.*` first, then the Vite configuration.
 */
export const VITEST_CONFIG_FILES = ['vitest.config', 'vite.config'].flatMap(name =>
  ['ts', 'mts', 'cts', 'js', 'mjs', 'cjs'].map(extension => `${name}.${extension}`),
);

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
 * Identifiers, including shorthand properties, are resolved to the string
 * literals of `const` declarations in the module.
 *
 * @param source - The module.
 * @returns The values; `undefined` for a value that is not a string literal.
 */
function findTestEnvironments(source: typescript.SourceFile): (string | undefined)[] {
  const constants = findStringConstants(source);
  const resolveValue = (expression: typescript.Expression): string | undefined =>
    typescript.isStringLiteralLike(expression)
      ? expression.text
      : typescript.isIdentifier(expression)
        ? constants.get(expression.text)
        : undefined;
  const environments: (string | undefined)[] = [];
  const visit = (node: typescript.Node, inTest: boolean): void => {
    if (inTest && typescript.isShorthandPropertyAssignment(node) && node.name.text === 'environment') {
      environments.push(resolveValue(node.name));
      return;
    }
    if (typescript.isPropertyAssignment(node)) {
      const name = getPropertyName(node.name);
      if (inTest && name === 'environment') environments.push(resolveValue(node.initializer));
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
 * Collects the `const` declarations of a module that are initialized with a
 * string literal.
 *
 * @param source - The module.
 * @returns The string values by the declared name.
 */
function findStringConstants(source: typescript.SourceFile): Map<string, string> {
  const constants = new Map<string, string>();
  const visit = (node: typescript.Node): void => {
    if (typescript.isVariableDeclarationList(node) && (node.flags & typescript.NodeFlags.Const) !== 0) {
      for (const { name, initializer } of node.declarations) {
        if (initializer && typescript.isIdentifier(name) && typescript.isStringLiteralLike(initializer)) {
          constants.set(name.text, initializer.text);
        }
      }
    }
    typescript.forEachChild(node, visit);
  };
  visit(source);
  return constants;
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
