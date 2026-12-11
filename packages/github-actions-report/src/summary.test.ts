import { summary } from '@actions/core';
import { afterEach, describe, expect, it } from 'vitest';

import { headerRow, statusLine } from './summary.js';

afterEach(() => {
  summary.emptyBuffer();
});

describe('headerRow', () => {
  it('builds header cells with escaped labels', () => {
    expect(headerRow('Package', 'Old < New')).toEqual([
      { data: 'Package', header: true },
      { data: 'Old &lt; New', header: true },
    ]);
  });

  it('renders as table header of the job summary', () => {
    const html = summary
      .emptyBuffer()
      .addTable([headerRow('File', 'Line'), ['a.ts', '3']])
      .stringify();

    expect(html).toBe('<table><tr><th>File</th><th>Line</th></tr><tr><td>a.ts</td><td>3</td></tr></table>\n');
  });

  it('builds an empty row without labels', () => {
    expect(headerRow()).toEqual([]);
  });
});

describe('statusLine', () => {
  it.each([
    ['success', '✅'],
    ['info', 'ℹ️'],
    ['warning', '⚠️'],
    ['failure', '❌'],
  ] as const)('prefixes the %s icon', (status, icon) => {
    expect(statusLine(status, 'Done.')).toBe(`${icon} Done.`);
  });

  it('keeps the content as HTML', () => {
    expect(statusLine('failure', '<strong>2 problems found.</strong>')).toBe('❌ <strong>2 problems found.</strong>');
  });

  it('prefixes a custom icon', () => {
    expect(statusLine({ icon: '🧪' }, 'Dry run: nothing changed.')).toBe('🧪 Dry run: nothing changed.');
  });

  it('leaves out an empty custom icon', () => {
    expect(statusLine({ icon: '' }, 'Done.')).toBe('Done.');
  });

  it('keeps a custom icon as HTML', () => {
    expect(statusLine({ icon: '<b>!</b>' }, 'Done.')).toBe('<b>!</b> Done.');
  });
});
