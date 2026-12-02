import { join } from 'node:path';

import typescript from 'typescript';

import { parseModule, readFirst } from './files.js';
import { TARGETS } from './get-target.js';
import type { Problem } from './internal.types.js';
import type { Target } from './target-config-check.types.js';

/**
 * The names of an ESLint flat configuration, in the order ESLint looks for them.
 */
export const ESLINT_CONFIG_FILES = [
  'eslint.config.js',
  'eslint.config.mjs',
  'eslint.config.cjs',
  'eslint.config.ts',
  'eslint.config.mts',
  'eslint.config.cts',
];

const ESLINT_CONFIG = '@simbo/eslint-config';

/**
 * The exports of `@simbo/eslint-config` that hold configurations per target,
 * such as `configs` and `unicornConfigs`.
 */
const CONFIGS_EXPORT = /^\w*[Cc]onfigs$/;

/**
 * The local names that refer to `@simbo/eslint-config` in a module.
 */
interface Bindings {
  /**
   * Names bound to a configurations export, such as `configs`.
   */
  configs: Set<string>;

  /**
   * Names bound to a whole module, such as `simbo` in `import * as simbo`.
   */
  modules: Set<string>;
}

/**
 * Checks that the ESLint configuration of a package uses the configurations
 * of `@simbo/eslint-config` for its target, and only those. It follows the
 * bindings of imports and `require()` calls from `@simbo/eslint-config` and
 * its sub-paths, so renamed imports are found and comments are ignored. In
 * `@simbo/eslint-config` itself, relative imports count as well.
 *
 * @param directory - The package directory.
 * @param target - The target of the package.
 * @param name - The name of the package, if it has one.
 * @returns The problems found.
 * @throws {TargetConfigFileError} If the configuration has syntax errors.
 */
export async function checkEslintConfig(directory: string, target: Target, name?: string): Promise<Problem[]> {
  const config = await readFirst(directory, ESLINT_CONFIG_FILES);
  if (!config) return [];
  const isSource = (specifier: string): boolean =>
    specifier === ESLINT_CONFIG ||
    specifier.startsWith(`${ESLINT_CONFIG}/`) ||
    (name === ESLINT_CONFIG && specifier.startsWith('.'));
  const used = findUsedTargets(parseModule(join(directory, config.file), config.text), isSource);
  if (used.length === 1 && used[0] === target) return [];
  const suffix = used.length === 0 ? '' : ` (found ${used.join(', ')})`;
  return [
    {
      file: config.file,
      rule: 'eslint',
      message: `must use only the ${target} configurations of ${ESLINT_CONFIG}${suffix}`,
    },
  ];
}

/**
 * Finds the targets whose configurations a module uses.
 *
 * @param source - The module.
 * @param isSource - Whether a module specifier refers to `@simbo/eslint-config`.
 * @returns The targets in the order of {@link TARGETS}.
 */
function findUsedTargets(source: typescript.SourceFile, isSource: (specifier: string) => boolean): Target[] {
  const bindings = findBindings(source, isSource);
  const used = new Set<string>();
  const visit = (node: typescript.Node): void => {
    const access = getTargetAccess(node);
    if (access && isConfigsReference(access.object, bindings)) used.add(access.target);
    typescript.forEachChild(node, visit);
  };
  visit(source);
  return TARGETS.filter(target => used.has(target));
}

/**
 * Collects the local names that a module binds to `@simbo/eslint-config`.
 *
 * @param source - The module.
 * @param isSource - Whether a module specifier refers to `@simbo/eslint-config`.
 * @returns The bindings.
 */
function findBindings(source: typescript.SourceFile, isSource: (specifier: string) => boolean): Bindings {
  const bindings: Bindings = { configs: new Set(), modules: new Set() };
  const visit = (node: typescript.Node): void => {
    if (
      typescript.isImportDeclaration(node) &&
      typescript.isStringLiteral(node.moduleSpecifier) &&
      isSource(node.moduleSpecifier.text)
    ) {
      addImportBindings(node.importClause, bindings);
    } else if (typescript.isVariableDeclaration(node) && node.initializer && isRequireOf(node.initializer, isSource)) {
      addPatternBindings(node.name, bindings);
    }
    typescript.forEachChild(node, visit);
  };
  visit(source);
  return bindings;
}

/**
 * Adds the bindings of an import clause.
 *
 * @param clause - The import clause, if any.
 * @param bindings - The bindings to add to.
 */
function addImportBindings(clause: typescript.ImportClause | undefined, bindings: Bindings): void {
  if (!clause) return;
  if (clause.name) bindings.modules.add(clause.name.text);
  const named = clause.namedBindings;
  if (named && typescript.isNamespaceImport(named)) {
    bindings.modules.add(named.name.text);
  } else if (named) {
    for (const element of named.elements) {
      if (CONFIGS_EXPORT.test((element.propertyName ?? element.name).text)) bindings.configs.add(element.name.text);
    }
  }
}

/**
 * Adds the bindings of a variable declared from a `require()` call.
 *
 * @param name - The declared name or destructuring pattern.
 * @param bindings - The bindings to add to.
 */
function addPatternBindings(name: typescript.BindingName, bindings: Bindings): void {
  if (typescript.isIdentifier(name)) {
    bindings.modules.add(name.text);
    return;
  }
  if (!typescript.isObjectBindingPattern(name)) return;
  for (const element of name.elements) {
    const property = element.propertyName ?? element.name;
    if (
      typescript.isIdentifier(property) &&
      typescript.isIdentifier(element.name) &&
      CONFIGS_EXPORT.test(property.text)
    ) {
      bindings.configs.add(element.name.text);
    }
  }
}

/**
 * Checks whether an expression is `require()` or `import()` of
 * `@simbo/eslint-config`, optionally awaited.
 *
 * @param expression - The expression.
 * @param isSource - Whether a module specifier refers to `@simbo/eslint-config`.
 * @returns Whether it loads `@simbo/eslint-config`.
 */
function isRequireOf(expression: typescript.Expression, isSource: (specifier: string) => boolean): boolean {
  const call = typescript.isAwaitExpression(expression) ? expression.expression : expression;
  if (!typescript.isCallExpression(call)) return false;
  const argument = call.arguments.at(0);
  const callee = call.expression;
  const isLoader =
    (typescript.isIdentifier(callee) && callee.text === 'require') ||
    callee.kind === typescript.SyntaxKind.ImportKeyword;
  return isLoader && argument !== undefined && typescript.isStringLiteral(argument) && isSource(argument.text);
}

/**
 * Reads an access of a target property, such as `configs.node` or `configs['node']`.
 *
 * @param node - The node.
 * @returns The accessed object and target, or `undefined` if the node is no such access.
 */
function getTargetAccess(node: typescript.Node): { object: typescript.Expression; target: string } | undefined {
  const toAccess = (
    object: typescript.Expression,
    name: string,
  ): { object: typescript.Expression; target: string } | undefined =>
    (TARGETS as readonly string[]).includes(name) ? { object, target: name } : undefined;
  if (typescript.isPropertyAccessExpression(node)) return toAccess(node.expression, node.name.text);
  if (typescript.isElementAccessExpression(node) && typescript.isStringLiteral(node.argumentExpression)) {
    return toAccess(node.expression, node.argumentExpression.text);
  }
  return undefined;
}

/**
 * Checks whether an expression refers to a configurations export of
 * `@simbo/eslint-config`: a bound name such as `configs`, or a property such
 * as `simbo.configs` or `simbo['configs']` of a bound module.
 *
 * @param object - The expression.
 * @param bindings - The bindings of the module.
 * @returns Whether the expression refers to a configurations export.
 */
function isConfigsReference(object: typescript.Expression, bindings: Bindings): boolean {
  if (typescript.isIdentifier(object)) return bindings.configs.has(object.text);
  const access = typescript.isPropertyAccessExpression(object)
    ? { module: object.expression, property: object.name.text }
    : typescript.isElementAccessExpression(object) && typescript.isStringLiteral(object.argumentExpression)
      ? { module: object.expression, property: object.argumentExpression.text }
      : undefined;
  return (
    access !== undefined &&
    typescript.isIdentifier(access.module) &&
    bindings.modules.has(access.module.text) &&
    CONFIGS_EXPORT.test(access.property)
  );
}
