# Simbo's CSpell Dictionaries

📦
[**`@simbo/cspell-dictionaries`**](https://npmjs.com/package/@simbo/cspell-dictionaries)

[CSpell](https://cspell.org/) dictionaries with names, ordinary English words,
widespread technical terms, and abbreviations that CSpell does not know yet.
[`@simbo/cspell-config`](https://npmjs.com/package/@simbo/cspell-config) imports
them, so projects that use it need nothing else.

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`. CSpell 9 and 10 are supported.

## Installation

Only needed without `@simbo/cspell-config`. Install cspell and
`@simbo/cspell-dictionaries` from the npm registry:

```bash
npm i -D cspell @simbo/cspell-dictionaries
```

## Usage

Import the dictionaries in your
[CSpell configuration](https://cspell.org/docs/Configuration), for example a
`.cspell.yml`:

```yml
import: '@simbo/cspell-dictionaries'
```

This adds and enables three dictionaries:

- `simbo-names` (`dictionaries/names.txt`): names of people, products, fonts,
  and packages.
- `simbo-terms` (`dictionaries/terms.txt`): ordinary English words and
  widespread technical terms.
- `simbo-abbreviations` (`dictionaries/abbreviations.txt`): abbreviations.

It also enables two dictionaries that come with CSpell for all files, since
CSpell enables them only for some file types:

- `fonts`: font names.
- `fullstack`: terms of web and fullstack development.

## Adding Words

The dictionaries grow with every such word that a project finds. If CSpell flags
a word that belongs in a dictionary,
[open an issue](https://github.com/simbo/packages/issues) instead of rewording
your text. Only words that make no sense outside one project belong in that
project's configuration.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
