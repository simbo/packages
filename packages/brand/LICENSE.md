# License

The brand, the workspace `packages/brand` of `simbo/packages` and its npm
package `@simbo/brand`, contains five kinds of content: code and texts, each
under its own license; brand assets and other image files, with all rights
reserved ([0020](docs/decisions/0020-licensing-of-the-brand.md)); and fonts
under the license of their authors.

The brand kit contains the design tokens, texts, brand assets, and its manifest,
and three kinds of other image files: the figures of the brand guide, the drafts
of the exploration of the artwork, and the README showcase.

## Code

The code is licensed under the MIT license:

- the TypeScript and HTML files in `artwork/source/` and the TypeScript files in
  `graphics/source/`, `avatar/source/`, and `bots/source/`

- the shared code in `lib/` and the scripts of the brand kit in `kit/`

- the design tokens in `tokens/`
  ([0026](docs/decisions/0026-design-tokens-as-values.md))

- the code examples and templates in the Markdown files

- the configuration of the workspace, the manifest of the brand kit, and the
  build manifests `avatar/web/manifest.json` and
  `artwork/source/bitmaps/sources.json`

The MIT license applies only to these files. The words "associated documentation
files" in its text do not extend it to the texts or the brand assets.

The MIT license covers the code as code. It grants no rights in the artwork that
the code draws. Of the image files it builds, from the workspace or a copy of
it, those that the brand kit publishes are brand assets under the usage policy;
the others are other image files. Signs drawn with changed code that are built
on the construction of the artwork are not licensed either; section 4 of the
usage policy excludes them.

### MIT License

Copyright (c) 2026 Simon Lepel

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Texts

Every Markdown file outside `fonts/` is © 2026 Simon Lepel and licensed under
[Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International](https://creativecommons.org/licenses/by-nc-nd/4.0/)
(CC BY-NC-ND 4.0). Its code examples and templates and the text of the MIT
license are excluded.

## Brand Assets

The brand assets, as section 1 of the [brand usage policy](BRAND-USAGE.md)
defines them, are © Simon Lepel as far as the law protects them, all rights
reserved.

Beyond what the law allows, they may be used only as the policy allows.

The other image files in the workspace are © Simon Lepel as far as the law
protects them, all rights reserved. They include drafts, sketches, figures, the
README showcase, the pictures of independent projects, the sources of the
artwork, and the exports of the avatar and the bots. A file among them that is
identical to a brand asset is that brand asset. The usage policy does not cover
the others. The masters of the avatar and the bots, the previous avatar, and the
drafts of the bots are in
[`simbo/brand-sources`](https://github.com/simbo/brand-sources) under its own
license.

## Fonts

The font files in `fonts/` are © their authors and licensed under the SIL Open
Font License 1.1, as the license file next to them states. They are kept to
build the graphics and for documents and slides.
