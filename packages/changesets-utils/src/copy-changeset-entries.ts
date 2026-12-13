import { copyFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';

/**
 * Copies files of `.changeset/` to the `.changeset/` directory of another
 * root, so that `readChangesets()` of `@changesets/read` can read exactly
 * those files with its own rules.
 *
 * @param rootDir - The root directory with `.changeset/`.
 * @param targetRoot - The root directory to copy to; its `.changeset/` is created.
 * @param entries - The paths relative to `.changeset/`, such as `brave-cats.md` or `pre/old-dogs.md`.
 * @throws {Error} if a file cannot be copied.
 */
export async function copyChangesetEntries(
  rootDir: string,
  targetRoot: string,
  entries: readonly string[],
): Promise<void> {
  await mkdir(join(targetRoot, '.changeset'), { recursive: true });
  await Promise.all(
    entries.map(async entry => {
      const target = join(targetRoot, '.changeset', entry);
      await mkdir(dirname(target), { recursive: true });
      await copyFile(join(rootDir, '.changeset', entry), target);
    }),
  );
}
