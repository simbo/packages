# CSS Reset and Normalize

📦
[**`css-reset-and-normalize`**](https://npmjs.com/package/css-reset-and-normalize)

A combination of CSS reset and normalize, available as CSS and SCSS.

## Features

- Based on [CSS Reset 2.0](https://meyerweb.com/eric/tools/css/reset/) (public
  domain) by Eric Meyer,
  [normalize.css 8.0.1](https://github.com/necolas/normalize.css) (MIT) by
  Nicolas Gallagher and Jonathan Neal, and the
  [Bootstrap 4.5.3 Reboot](https://github.com/twbs/bootstrap/blob/v4.5.3/scss/_reboot.scss)
  (MIT) by Twitter Inc.
- Optional addons `button-reset` and `link-reset`.
- Built with [Lightning CSS](https://lightningcss.dev/) for the browsers of
  [`@simbo/browserslist-config`](https://www.npmjs.com/package/@simbo/browserslist-config).
- Every rule is explained in a comment of the
  [sources](https://github.com/simbo/packages/tree/main/packages/css-reset-and-normalize/src/).
  Chris Coyier's article
  [Reboot, Resets, and Reasoning](https://css-tricks.com/reboot-resets-reasoning/)
  explains the approach.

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

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2015/)
