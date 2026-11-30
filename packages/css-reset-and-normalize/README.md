# CSS Reset and Normalize

📦
[**`css-reset-and-normalize`**](https://npmjs.com/package/css-reset-and-normalize)

A combination of CSS reset and normalize, available as CSS and SCSS.

## Features

- [modern-normalize](https://github.com/sindresorhus/modern-normalize) (MIT) by
  Sindre Sorhus corrects browser inconsistencies; the build bundles it, so the
  package has no dependencies.
- A reset on top removes the default margins, paddings, list markers, quotes,
  heading sizes, and borders, following
  [CSS Reset 2.0](https://meyerweb.com/eric/tools/css/reset/) (public domain) by
  Eric Meyer, with parts adapted from the
  [Reboot of Bootstrap 5.3.3](https://github.com/twbs/bootstrap/blob/v5.3.3/scss/_reboot.scss)
  (MIT). It resets the line height to 1, takes the font style and weight of the
  context for elements like `th`, `i`, and `cite`, aligns table cells on the
  baseline, and disables the zoom on double tap.
- Font stacks of [Primer Primitives](https://github.com/primer/primitives) (MIT)
  for sans-serif and monospace text, with the color emoji fonts of all
  platforms.
- All rules use `:where()` and have zero specificity, so every selector of your
  stylesheets wins over them: the build wraps the selectors of modern-normalize,
  and the reset and the addons are written that way. Only rules for
  pseudo-elements, such as `::before`, and the rule that always hides `[hidden]`
  keep their specificity.
- Media elements are blocks that do not overflow their container.
- Focus styles stay with the browsers, which show them for `:focus-visible`.
- Optional addons `button-reset` and `link-reset`.
- Built with [Lightning CSS](https://lightningcss.dev/) for the browsers of
  [`@simbo/browserslist-config`](https://www.npmjs.com/package/@simbo/browserslist-config).
- Every rule is explained in a comment of the
  [sources](https://github.com/simbo/packages/tree/main/packages/css-reset-and-normalize/src/)
  and the SCSS files.

## Requirements

Supports the browsers of `baseline widely available with downstream`, the query
of `@simbo/browserslist-config`.

## Installation

Install `css-reset-and-normalize` from the npm registry:

```bash
npm i css-reset-and-normalize
```

Or load the CSS from a CDN, for example
`https://cdn.jsdelivr.net/npm/css-reset-and-normalize@3/css/reset-and-normalize.min.css`
or
`https://unpkg.com/css-reset-and-normalize@3/css/reset-and-normalize.min.css`.

## Usage

The package contains these files:

| File                                                                              | Content                                    |
| --------------------------------------------------------------------------------- | ------------------------------------------ |
| `css/reset-and-normalize.css`, `css/reset-and-normalize.min.css`                  | The reset and normalize, the package entry |
| `css/button-reset.css`, `css/button-reset.min.css`                                | The optional button reset                  |
| `css/link-reset.css`, `css/link-reset.min.css`                                    | The optional link reset                    |
| `scss/reset-and-normalize.scss`, `scss/button-reset.scss`, `scss/link-reset.scss` | The commented sources for Sass             |

Link the CSS in HTML:

```html
<link rel="stylesheet" href="path/to/css/reset-and-normalize.min.css" />
```

Import it in a bundler such as Vite:

```js
import 'css-reset-and-normalize';
import 'css-reset-and-normalize/css/button-reset.min.css';
```

Use the SCSS files with Sass:

```scss
@use 'css-reset-and-normalize/scss/reset-and-normalize';
@use 'css-reset-and-normalize/scss/button-reset';
@use 'css-reset-and-normalize/scss/link-reset';
```

Include the addons after the base.

To put the reset into a cascade layer, so that all styles outside of layers win
over it, import it with `layer()`:

```css
@import url('css-reset-and-normalize/css/reset-and-normalize.min.css')
layer(reset);
```

Lists without markers lose their list semantics in Safari's VoiceOver. Add
`role="list"` to lists whose semantics matter.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2015/)
