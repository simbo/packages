import { createGitFixture, type GitFixture, type GitFixtureFiles } from '@simbo/git-fixture';
import { expect, vi } from 'vitest';

/**
 * A Changesets configuration for Changesets 3.
 */
export const CONFIG = {
  $schema: 'https://unpkg.com/@changesets/config@4.0.1/schema.json',
  changelog: false,
  commit: false,
  fixed: [],
  linked: [],
  access: 'public',
  baseBranch: 'main',
  updateInternalDependencies: 'patch',
  ignore: [],
} as const;

/**
 * Serializes a value as a JSON file.
 *
 * @param value - The value.
 * @returns The file contents.
 */
export function json(value: unknown): string {
  return `${JSON.stringify(value, undefined, 2)}\n`;
}

/**
 * Creates the contents of a changeset file.
 *
 * @param releases - The version types by package name.
 * @param summary - The summary.
 * @returns The file contents.
 */
export function changeset(releases: Record<string, string>, summary = 'A change.'): string {
  const lines = Object.entries(releases).map(([name, type]) => `"${name}": ${type}`);
  return `---\n${lines.join('\n')}\n---\n\n${summary}\n`;
}

/**
 * Creates the files of a pnpm monorepo with the public packages `a` and `b`,
 * the private package `c`, and a Changesets configuration.
 *
 * @param config - Configuration fields that replace the defaults.
 * @returns The files.
 */
export function monorepoFiles(config: Record<string, unknown> = {}): GitFixtureFiles {
  return {
    'package.json': json({ name: 'root', version: '0.0.0', private: true }),
    'pnpm-workspace.yaml': 'packages:\n  - packages/*\n',
    'packages/a/package.json': json({ name: 'a', version: '1.0.0' }),
    'packages/a/index.js': 'export const a = 1;\n',
    'packages/b/package.json': json({ name: 'b', version: '2.0.0' }),
    'packages/b/index.js': 'export const b = 1;\n',
    'packages/c/package.json': json({ name: 'c', version: '3.0.0', private: true }),
    'packages/c/index.js': 'export const c = 1;\n',
    '.changeset/config.json': json({ ...CONFIG, ...config }),
  };
}

/**
 * Creates the files of a single package repository with a Changesets configuration.
 *
 * @param config - Configuration fields that replace the defaults.
 * @returns The files.
 */
export function singlePackageFiles(config: Record<string, unknown> = {}): GitFixtureFiles {
  return {
    'package.json': json({ name: 'single', version: '1.0.0' }),
    'index.js': 'export const single = 1;\n',
    '.changeset/config.json': json({ ...CONFIG, ...config }),
  };
}

/**
 * Creates a repository with an initial commit on `main` and runs the Git
 * commands of the code under test with the neutral configuration of the
 * fixture.
 *
 * @param files - The files of the initial commit.
 * @returns The fixture.
 */
export async function createRepository(files: GitFixtureFiles): Promise<GitFixture> {
  const repo = await createGitFixture({ files });
  for (const [name, value] of Object.entries(repo.env)) vi.stubEnv(name, value);
  return repo;
}

/**
 * Matches a string that contains a text, typed for object literals in expectations.
 *
 * @param text - The expected part.
 * @returns The asymmetric matcher.
 */
export function containing(text: string): string {
  return expect.stringContaining(text) as string;
}

/**
 * Matches any string, typed for object literals in expectations.
 *
 * @returns The asymmetric matcher.
 */
export function anyString(): string {
  return expect.any(String) as string;
}
