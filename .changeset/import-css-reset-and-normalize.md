---
'css-reset-and-normalize': major
---

Move `css-reset-and-normalize` into this repository and build it for the
browsers of `@simbo/browserslist-config`.

- Ship CSS and SCSS only; the LESS and Stylus variants are removed.
- Build `css/` with Lightning CSS for
  `baseline widely available with downstream`: it adds the vendor prefixes these
  browsers need, such as `-webkit-user-select`, and splits selector lists with
  vendor pseudo-elements and pseudo-classes into separate rules, so one
  unsupported selector no longer drops the whole rule.
- Keep the comments in the SCSS files only; `css/*.css` is no longer commented.
- Remove the fallback `content: ''` before `content: none` for quotes.
- Declare `exports` for the package entry and every CSS and SCSS file, mark the
  stylesheets as `sideEffects`, and point `homepage`, `repository`, and `bugs`
  to this repository.

Replace imports of `less/` and `stylus/` with the CSS or SCSS files. Imports of
files outside `css/` and `scss/` no longer resolve through `exports`. The SCSS
paths are unchanged, so
`@use 'css-reset-and-normalize/scss/reset-and-normalize'` keeps working.
