# css-reset-and-normalize

## 3.0.0

### Major Changes

- 6f1855a: Rebuild `css-reset-and-normalize` on modern-normalize with a
  zero-specificity reset for the browsers of `@simbo/browserslist-config`, and
  move it into this repository.

  - Ship CSS and SCSS only; the LESS and Stylus variants are removed.
  - Replace the normalize.css and Bootstrap Reboot rules with modern-normalize
    3, which the build bundles. It sets a system font stack, monospace fonts for
    code, `tab-size: 4`, and keeps bold `b` and `strong`, italic `em` and `i`,
    and the default sizes of `small`, `sub`, `sup`, and `code`.
  - Rewrite the reset on top of it: it removes the margins and paddings of block
    elements, the list markers, quotes, heading sizes and weights, and the
    borders of fieldsets and horizontal rules. Its rules use `:where()` and have
    zero specificity. The line height stays 1, also for form controls, which
    take the complete font of their context.
  - Display `img`, `picture`, `video`, `canvas`, and `svg` as blocks with
    `max-width: 100%`; images and videos keep their aspect ratio.
  - Keep the browsers' focus styles: remove the rules that hid the outline of
    focused elements, buttons, and links, and the forced outline on focused
    buttons.
  - Hide `[hidden]` elements with `!important`, except `hidden="until-found"`.
  - Remove the rules for Internet Explorer and legacy browsers,
    `touch-action: manipulation`, the rule that hid the search cancel button,
    and `text-align: left` on `body`.
  - `button-reset` uses `appearance: none` instead of `appearance: button`, and
    `link-reset` uses zero specificity.
  - Build `css/` with Lightning CSS for
    `baseline widely available with downstream`; it adds the vendor prefixes
    these browsers need. Every file starts with a license comment with the
    package version and the copyright; the other comments stay only in the SCSS
    files.
  - Declare `exports` for the package entry and every CSS and SCSS file, mark
    the stylesheets as `sideEffects`, and point `homepage`, `repository`, and
    `bugs` to this repository.

  Replace imports of `less/` and `stylus/` with the CSS or SCSS files; the SCSS
  paths are unchanged, so
  `@use 'css-reset-and-normalize/scss/reset-and-normalize'` keeps working.
  Imports of other files no longer resolve through `exports`. Check layouts that
  relied on the previous behavior: inline images are now blocks, `b` and `i` are
  bold and italic again, the default font is a system font stack instead of
  `sans-serif`, and stylesheets that relied on the specificity of the reset may
  now override it.
