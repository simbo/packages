import { describe, expect, it } from 'vitest';

import { code, escapeHtml } from './html.js';

describe('escapeHtml', () => {
  it('escapes the special characters of HTML', () => {
    expect(escapeHtml(`<a href="x">Tom & Jerry's</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;',
    );
  });

  it('keeps plain text', () => {
    expect(escapeHtml('packages/core/src/index.ts')).toBe('packages/core/src/index.ts');
  });
});

describe('code', () => {
  it('wraps the escaped text in a code element', () => {
    expect(code('@simbo/<name>')).toBe('<code>@simbo/&lt;name&gt;</code>');
  });
});
