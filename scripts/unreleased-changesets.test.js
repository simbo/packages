import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { promisify } from 'node:util';

import { afterEach, expect, test, vi } from 'vitest';

// A relative import, because a root dependency on a library would break the Turbo boundaries.
import { createGitFixture } from '../packages/git-fixture/dist/index.js';

import { describeUnreleased, getUnreleasedChangesets } from './unreleased-changesets.js';

// Each test creates a real Git repository and worktree, which is slow on a loaded machine.
vi.setConfig({ testTimeout: 20_000 });

const execFileAsync = promisify(execFile);
const script = new URL('unreleased-changesets.js', import.meta.url).pathname;

/**
 * @type {(() => Promise<void>)[]}
 */
const cleanups = [];
afterEach(async () => {
  vi.unstubAllEnvs();
  await Promise.all(cleanups.splice(0).map(async cleanup => cleanup()));
});

/**
 * Creates a committed monorepo with the packages `a` and `b` and a Changesets
 * configuration that ignores `b`.
 *
 * @param {Record<string, string>} [files] - Additional files of the initial commit.
 * @returns {Promise<import('../packages/git-fixture/dist/index.js').GitFixture>} The fixture.
 */
async function fixture(files = {}) {
  const repo = await createGitFixture({
    files: {
      'package.json': JSON.stringify({ name: 'root', version: '0.0.0', private: true }),
      'pnpm-workspace.yaml': 'packages:\n  - packages/*\n',
      'packages/a/package.json': JSON.stringify({ name: 'a', version: '1.0.0' }),
      'packages/b/package.json': JSON.stringify({ name: 'b', version: '1.0.0' }),
      '.changeset/config.json': JSON.stringify({ changelog: false, baseBranch: 'main', ignore: ['b'] }),
      '.changeset/README.md': '# Changesets\n',
      ...files,
    },
  });
  cleanups.push(repo.cleanup);
  for (const [name, value] of Object.entries(repo.env)) vi.stubEnv(name, value);
  return repo;
}

/**
 * Creates the contents of a changeset file.
 *
 * @param {string} name - Package name.
 * @returns {string} The file contents.
 */
function changeset(name) {
  return `---\n"${name}": patch\n---\n\nA change.\n`;
}

test('reports a commit without changesets as released', async () => {
  const repo = await fixture();

  await expect(getUnreleasedChangesets({ root: repo.dir })).resolves.toEqual({
    commit: await repo.git(['rev-parse', 'HEAD']),
    pending: [],
    problems: [],
    unreleased: false,
  });
});

test('ignores changesets that changeset version would not consume', async () => {
  const repo = await fixture({ '.changeset/ignored.md': changeset('b') });

  await expect(getUnreleasedChangesets({ root: repo.dir })).resolves.toMatchObject({ unreleased: false });
});

test('reports pending and invalid changesets as unreleased', async () => {
  const repo = await fixture({ '.changeset/pending.md': changeset('a'), '.changeset/broken.md': '' });

  const result = await getUnreleasedChangesets({ root: repo.dir });

  expect(result).toMatchObject({ pending: ['.changeset/pending.md'], unreleased: true });
  expect(result.problems.map(({ file }) => file)).toEqual(['.changeset/broken.md']);
  expect(describeUnreleased(result)).toBe(
    'pending: .changeset/pending.md\ninvalid: .changeset/broken.md: could not parse changeset - file is empty.',
  );
});

test('checks the base of a merge commit, not the changesets it adds', async () => {
  const repo = await fixture();
  await repo.git(['switch', '--quiet', '--create', 'feature']);
  await repo.commit('feature', { '.changeset/feature.md': changeset('a') });
  await repo.git(['switch', '--quiet', 'main']);
  await repo.git(['merge', '--quiet', '--no-ff', '--message', 'merge', 'feature']);

  await expect(getUnreleasedChangesets({ root: repo.dir, ref: 'HEAD^1' })).resolves.toMatchObject({
    unreleased: false,
  });
  await expect(getUnreleasedChangesets({ root: repo.dir })).resolves.toMatchObject({ unreleased: true });
  expect(await repo.git(['worktree', 'list', '--porcelain'])).not.toContain('unreleased-changesets-');
});

test('checks the commit, not uncommitted changes of the checkout', async () => {
  const repo = await fixture();
  await repo.write('.changeset/uncommitted.md', changeset('a'));

  await expect(getUnreleasedChangesets({ root: repo.dir })).resolves.toMatchObject({ unreleased: false });
});

test('writes the result and fails with --require-released for unreleased changesets', async () => {
  const repo = await fixture({ '.changeset/pending.md': changeset('a') });
  const outputDir = await mkdtemp(join(tmpdir(), 'unreleased-changesets-output-'));
  cleanups.push(async () => rm(outputDir, { recursive: true, force: true }));
  const output = join(outputDir, 'output');
  const env = { ...process.env, GITHUB_OUTPUT: output };

  const report = await execFileAsync(process.execPath, [script, 'HEAD'], { cwd: repo.dir, env });
  expect(report.stdout).toContain('has unreleased changesets:\npending: .changeset/pending.md');

  /**
  @type {{ code?: number, stderr?: string }}
   */
  const failure = await execFileAsync(process.execPath, [script, 'HEAD', '--require-released'], {
    cwd: repo.dir,
    env,
  }).then(
    () => ({}),
    (/** @type {unknown} */ error) => /** @type {{ code?: number, stderr?: string }} */ (error),
  );
  expect(failure.code).toBe(1);
  expect(failure.stderr).toMatch(
    /^::error title=Unreleased Changesets::The base commit [0-9a-f]{7} has unreleased changesets/,
  );

  expect(await readFile(output, 'utf8')).toBe('result=true\nresult=true\n');
});
