/**
 * Finds the changesets of a commit that are not released yet.
 *
 * Run from the repository root: `node scripts/unreleased-changesets.js [ref]`
 * checks out `ref` (default `HEAD`) into a temporary worktree and asks
 * `@simbo/changesets-utils` which changeset files `changeset version` would
 * consume. Invalid changesets count as unreleased too, since they keep the
 * release from running. The output `result` (`true` or `false`) is written to
 * GITHUB_OUTPUT.
 *
 * With `--require-released`, unreleased changesets fail instead, with an error
 * annotation. Pull requests run it for the base commit (`HEAD^1` of the merge
 * commit), so that a pull request cannot merge before the previous merge is
 * released. Requires Git and the built `@simbo/changesets-utils`.
 */
import { execFile } from 'node:child_process';
import { appendFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { promisify } from 'node:util';

// A relative import, because a root dependency on a library would break the Turbo boundaries.
import { getChangesetStatus } from '../packages/changesets-utils/dist/index.js';

const execFileAsync = promisify(execFile);

/**
 * The suffix that resolves a ref to the commit it points to.
 */
const PEEL_TO_COMMIT = '^{commit}';

/**
 * The length of a short commit SHA in messages.
 */
const SHORT_SHA_LENGTH = 7;

/**
 * The unreleased changesets of a commit.
 *
 * @typedef {object} UnreleasedChangesets
 * @property {string} commit - Full SHA of the checked commit.
 * @property {string[]} pending - Changeset files that `changeset version` would consume.
 * @property {import('../packages/changesets-utils/dist/index.js').ChangesetProblem[]} problems - Problems that keep the release from running.
 * @property {boolean} unreleased - Whether the commit has pending changesets or problems.
 */

/**
 * Runs Git and returns its trimmed standard output.
 *
 * @param {string} cwd - Working directory.
 * @param {string[]} args - Git arguments.
 * @returns {Promise<string>} Standard output.
 */
async function git(cwd, args) {
  const { stdout } = await execFileAsync('git', args, { cwd, encoding: 'utf8' });
  return stdout.trim();
}

/**
 * Finds the unreleased changesets of a commit in a temporary worktree, so that
 * the checkout stays untouched.
 *
 * @param {{ root?: string, ref?: string }} [options] - Repository root and Git ref.
 * @returns {Promise<UnreleasedChangesets>} The unreleased changesets.
 */
export async function getUnreleasedChangesets({ root = process.cwd(), ref = 'HEAD' } = {}) {
  const commit = await git(root, ['rev-parse', '--verify', '--end-of-options', `${ref}${PEEL_TO_COMMIT}`]);
  const parent = await mkdtemp(join(tmpdir(), 'unreleased-changesets-'));
  const worktree = join(parent, 'worktree');
  try {
    await git(root, ['worktree', 'add', '--quiet', '--detach', worktree, commit]);
    const { pending, problems } = await getChangesetStatus({ cwd: worktree });
    return { commit, pending, problems, unreleased: pending.length > 0 || problems.length > 0 };
  } finally {
    await git(root, ['worktree', 'remove', '--force', worktree]).catch(() => {});
    await rm(parent, { recursive: true, force: true });
  }
}

/**
 * Describes the unreleased changesets for the log or an annotation.
 *
 * @param {UnreleasedChangesets} result - The unreleased changesets.
 * @returns {string} One line per pending file and problem.
 */
export function describeUnreleased({ pending, problems }) {
  return [
    ...pending.map(file => `pending: ${file}`),
    ...problems.map(({ file, message }) => `invalid: ${file ? `${file}: ` : ''}${message.split('\n', 1)[0]}`),
  ].join('\n');
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  try {
    if (!process.env.GITHUB_OUTPUT) throw new Error('GITHUB_OUTPUT is required for workflow outputs.');
    const args = process.argv.slice(2);
    const requireReleased = args.includes('--require-released');
    const ref = args.find(arg => !arg.startsWith('--')) ?? 'HEAD';
    const result = await getUnreleasedChangesets({ ref });
    const short = result.commit.slice(0, SHORT_SHA_LENGTH);
    await appendFile(process.env.GITHUB_OUTPUT, `result=${String(result.unreleased)}\n`);

    if (!result.unreleased) {
      process.stdout.write(`✅ ${short} has no unreleased changesets.\n`);
    } else if (requireReleased) {
      throw new Error(
        `The base commit ${short} has unreleased changesets, so the previous merge is not released yet. ` +
          `Update the branch once the release commit is on main.\n${describeUnreleased(result)}`,
      );
    } else {
      process.stdout.write(`📄 ${short} has unreleased changesets:\n${describeUnreleased(result)}\n`);
    }
  } catch (error) {
    const message = (error instanceof Error ? error.message : String(error))
      .replaceAll('%', '%25')
      .replaceAll('\r', '%0D')
      .replaceAll('\n', '%0A');
    process.stderr.write(`::error title=Unreleased Changesets::${message}\n`);
    process.exitCode = 1;
  }
}
