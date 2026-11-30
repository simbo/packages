---
'css-reset-and-normalize': minor
---

Give all rules zero specificity with `:where()`, including those of
modern-normalize.

- The build wraps the selectors of modern-normalize in `:where()`, keeping its
  comments in the SCSS files. Pseudo-elements stay outside of `:where()`.
- The rules of the reset that override modern-normalize, such as those for
  `html`, `code`, and form controls, and the rules of `button-reset` use
  `:where()` too.
- Only rules for pseudo-elements and the rule for `[hidden]` keep their
  specificity.

Element selectors of your stylesheets now win over these rules even when they
come before the reset, and `button` selectors win over `button-reset`. Check
styles that relied on the reset winning.
