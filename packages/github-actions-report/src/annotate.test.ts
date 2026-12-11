import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { annotate, annotationPath } from './annotate.js';

let temporary: string;
let workspace: string;
let outside: string;
let output: string[];

/**
 * Returns the workflow commands that `@actions/core` wrote to the standard
 * output.
 *
 * @returns The commands, without line breaks.
 */
function commands(): string[] {
  return output.map(line => line.trim()).filter(line => line.startsWith('::'));
}

beforeEach(async () => {
  const prefix = join(tmpdir(), 'github-actions-report-');
  temporary = await realpath(await mkdtemp(prefix));
  workspace = join(temporary, 'workspace');
  outside = join(temporary, 'outside');
  await mkdir(join(workspace, 'packages', 'core'), { recursive: true });
  await mkdir(outside);
  output = [];
  vi.spyOn(process.stdout, 'write').mockImplementation(chunk => {
    output.push(String(chunk));
    return true;
  });
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(temporary, { recursive: true, force: true });
});

describe('annotationPath', () => {
  it('returns the path of a file inside the workspace relative to it', () => {
    expect(annotationPath(workspace, join(workspace, 'packages', 'core'), 'src/index.ts')).toBe(
      join('packages', 'core', 'src', 'index.ts'),
    );
  });

  it('resolves an absolute file', () => {
    expect(annotationPath(workspace, outside, join(workspace, 'README.md'))).toBe('README.md');
  });

  it('returns undefined for a file outside of the workspace', () => {
    expect(annotationPath(workspace, workspace, '../outside/a.ts')).toBeUndefined();
    expect(annotationPath(workspace, outside, 'a.ts')).toBeUndefined();
  });

  it('returns undefined for the workspace itself', () => {
    expect(annotationPath(workspace, workspace, '.')).toBeUndefined();
  });
});

describe('annotate', () => {
  it('reports warnings at their file and line when not failing', () => {
    annotate(
      [
        { message: 'Unused export.', file: 'src/index.ts', line: 3 },
        { message: 'Missing license.', file: 'package.json' },
      ],
      { workspace, rootDir: join(workspace, 'packages', 'core'), failing: false, title: 'Checker' },
    );

    expect(commands()).toEqual([
      '::warning title=Checker,file=packages/core/src/index.ts,line=3::Unused export.',
      '::warning title=Checker,file=packages/core/package.json::Missing license.',
    ]);
  });

  it('reports errors when failing', () => {
    annotate([{ message: 'Potential secret.', file: 'config.yml', line: 12 }], {
      workspace,
      failing: true,
      title: 'Scanner',
    });

    expect(commands()).toEqual(['::error title=Scanner,file=config.yml,line=12::Potential secret.']);
  });

  it('reports annotations without a file without a location', () => {
    annotate([{ message: 'No configuration found.', line: 5 }], { workspace, failing: true, title: 'Checker' });

    expect(commands()).toEqual(['::error title=Checker::No configuration found.']);
  });

  it('names the absolute path of a file outside of the workspace in the message', () => {
    annotate(
      [
        { message: 'Potential secret.', file: 'a.ts', line: 7 },
        { message: 'Unreadable file.', file: 'b.ts' },
      ],
      { workspace, rootDir: outside, failing: false, title: 'Scanner' },
    );

    expect(commands()).toEqual([
      `::warning title=Scanner::Potential secret. (${join(outside, 'a.ts')}:7)`,
      `::warning title=Scanner::Unreadable file. (${join(outside, 'b.ts')})`,
    ]);
  });

  it('escapes the properties and message of the workflow command', () => {
    annotate([{ message: 'First line\nsecond line', file: 'a,b.ts' }], {
      workspace,
      failing: false,
      title: 'Check: 1',
    });

    expect(commands()).toEqual(['::warning title=Check%3A 1,file=a%2Cb.ts::First line%0Asecond line']);
  });

  it('reports nothing without annotations', () => {
    annotate([], { workspace, failing: true, title: 'Checker' });

    expect(commands()).toEqual([]);
  });
});
