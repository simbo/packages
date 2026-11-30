# Simbo's Browserslist Configuration

📦
[**`@simbo/browserslist-config`**](https://npmjs.com/package/@simbo/browserslist-config)

A shared [Browserslist](https://github.com/browserslist/browserslist)
configuration.

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`.

## Installation

Install `@simbo/browserslist-config` from the npm registry:

```bash
npm i -D @simbo/browserslist-config
```

## Usage

Extend the shared configuration in your `package.json`:

```json
{
  "browserslist": ["extends @simbo/browserslist-config"]
}
```

Tools that read Browserslist, such as Autoprefixer, Babel, Lightning CSS or Vite
plugins, pick up the configuration from there.

## Queries

The configuration consists of a single query:

```text
baseline widely available with downstream
```

[Baseline Widely Available](https://web.dev/baseline) covers the browser
versions that have supported the web platform features for at least 30 months.
`with downstream` adds browsers that are built on the same engines, such as
Samsung Internet, Opera or Chromium-based Android browsers.

The lower bound moves with updates of the Browserslist data: as features become
widely available, older browser versions drop out of the list. Keep
`caniuse-lite` and `baseline-browser-mapping` up to date to get the current
list, for example with:

```bash
npx update-browserslist-db@latest
```

To see which browsers the configuration currently resolves to in your project:

```bash
npx browserslist
```

## Deviating From the Shared Configuration

Additional queries widen the list, and queries starting with `not` narrow it:

```json
{
  "browserslist": [
    "extends @simbo/browserslist-config",
    "safari >= 15",
    "not op_mini all"
  ]
}
```

## TypeScript

Browserslist does not affect TypeScript. `@simbo/tsconfig/browser` follows the
same Baseline: its `lib` contains only APIs that are Baseline Widely Available,
because bundlers transpile syntax but add no polyfills. A project that supports
older browsers than the shared configuration lowers `lib` and `target` itself.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
