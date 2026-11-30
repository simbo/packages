# Simbo's ESLint Configurations

📦 [**`@simbo/eslint-config`**][`@simbo/eslint-config`]

Shared [ESLint] configurations for different environments and technology stacks
with utilities for configuration customization.

Requires **ESLint 10.4 or newer within v10** (flat config).

This package includes a curated set of ESLint-related dependencies:

- [`@eslint/js`]
- [`typescript-eslint`]
- [`eslint-plugin-unicorn`]
- [`eslint-plugin-n`]
- [`eslint-plugin-jsdoc`]
- [`eslint-config-prettier`]
- [`globals`]

Installing `@simbo/eslint-config` automatically includes these dependencies —
you do not need to add them separately.

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`.

## Installation

Install ESLint and `@simbo/eslint-config` from the npm registry:

```bash
npm i -D eslint @simbo/eslint-config
```

## Migration from v2

Upgrade ESLint to v10 and use a supported Node.js version before installing v3.
The configuration exports and Node.js/browser presets remain unchanged. Updated
core and plugin presets enable new checks, so run ESLint and review any fixes
before upgrading downstream projects.

The Unicorn preset retains standard JSDoc comments and public barrel exports.
Its naming and class-ordering checks do not override the existing TypeScript
conventions, and it does not require `Temporal` or `RegExp.escape()`. The
Node.js requirement above applies to running the linter, not to the code being
linted.

## Versioning

This package follows Semantic Versioning for its own changes. A release that can
make a previously passing lint run fail is a major release.

- **Major:** enables a rule, makes a rule option or severity stricter, removes a
  preset or export, or drops support for a Node.js or ESLint version.
- **Minor:** cannot add lint errors, for example a rule turned off, a relaxed
  option, or a new preset or export.
- **Patch:** documentation and internal changes that do not affect which errors
  are reported.

The bundled plugins are dependencies with caret ranges, so their own minor
releases reach your project without a release of this package. Upstream minor
releases can report new errors, for example after a bug fix. Use a lockfile to
keep a lint build stable until you update on purpose.

## Usage

Add one or more configurations to your eslint configuration file (e.g.
`eslint.config.ts`).

See [examples](#examples) below, or consult the [API reference].

> [!TIP]  
> Inspect and debug your configuration with the [ESLint Config
> Inspector][`@eslint/config-inspector`]:
>
> ```bash
> npx @eslint/config-inspector@latest --config=./eslint.config.ts
> ```

## Configurations

**All configuration exports are [`ConfigsRecord`] objects.**

A `ConfigsRecord` provides the following environments and variations:

```ts
import type { Linter } from 'eslint';

interface ConfigsRecord {
  node: {
    recommended: Linter.Config[]; // Recommended for Node.js projects
  };
  browser: {
    recommended: Linter.Config[]; // Recommended for browser projects
  };
  universal: {
    recommended: Linter.Config[]; // Recommended for Node.js and browser projects
  };
}
```

The `universal` configurations are for code that runs in Node.js and in browsers
alike. They report Node.js, browser and web worker globals except `console`, and
imports of `node:` modules. The configurations based on `eslint-plugin-n` have
no `browser` or `universal` variation.

### All-in-One Configurations

⭐️ Use the all-in-one `configs` export, which combines all configuration
supersets:

```ts
import { configs } from '@simbo/eslint-config';
```

### Combinable Configurations

#### Superset Configurations

Each of the following supersets extends curated third-party configurations:

- **Superset of [`@eslint/js`]**  
  _Exported as_ [`eslintJsConfigs`]

  ```ts
  import { eslintJsConfigs } from '@simbo/eslint-config/eslint-js';
  ```

  Reports JSON imports without the import attribute `type: 'json'` with
  [`no-restricted-syntax`], so that they follow the standard regardless of the
  bundler or TypeScript's `moduleResolution`:

  ```ts
  import data from './data.json' with { type: 'json' };
  export * from './data.json' with { type: 'json' };
  const lazy = await import('./data.json', { with: { type: 'json' } });
  ```

  Type-only imports and exports and paths with a query, such as Vite's
  `./data.json?url`, are not reported.

  > [!IMPORTANT]  
  > ESLint replaces rule options instead of merging them. If your project sets
  > its own `no-restricted-syntax`, it replaces this configuration's selectors
  > completely. Add them to your own options to keep the check.

- **Superset of [`typescript-eslint`]**  
  _Exported as_ [`typescriptEslintConfigs`]

  ```ts
  import { typescriptEslintConfigs } from '@simbo/eslint-config/typescript-eslint';
  ```

- **Superset of [`eslint-plugin-unicorn`]**  
  _Exported as_ [`unicornConfigs`]

  ```ts
  import { unicornConfigs } from '@simbo/eslint-config/unicorn';
  ```

- **Superset of [`eslint-plugin-jsdoc`]**  
  _Exported as_ [`jsdocConfigs`]

  ```ts
  import { jsdocConfigs } from '@simbo/eslint-config/jsdoc';
  ```

- **Superset of [`eslint-plugin-n`]**  
  _Exported as_ [`nConfigs`]

  ```ts
  import { nConfigs } from '@simbo/eslint-config/n';
  ```

  Reports synchronous Node.js APIs with `n/no-sync`. Where a sync call is
  required, disable the rule for that line and name the reason:
  `// eslint-disable-next-line n/no-sync -- <reason>`.

  The Node.js version checks read `engines.node` from the nearest
  `package.json`. Without it, they assume `>=16.0.0` and report newer APIs such
  as `import.meta.dirname`, so set `engines` in every linted package.

- **Superset of [`eslint-config-prettier`]**  
  _Exported as_ [`prettierConfigs`]

  ```ts
  import { prettierConfigs } from '@simbo/eslint-config/prettier';
  ```

#### Custom Configurations

- **Overrides tailored for spec files and mocks.**  
  _Exported as_ [`testingConfigs`]

  ```ts
  import { testingConfigs } from '@simbo/eslint-config/testing';
  ```

## Utilities

Utilities can be imported from either `@simbo/eslint-config` or
`@simbo/eslint-config/utils`.

- [**`setRulesToOff`**][`setRulesToOff`]

  Creates a rule set with all specified rules turned off.

- [**`noRestrictedGlobalsRule`**][`noRestrictedGlobalsRule`]

  Creates a rule set with ESLint's [`no-restricted-globals`] rule to restrict
  use of all global variables in a specific context, with an optional
  allow-list.

- **`globals`**

  Re-export from [`globals`].

- **`parser`**

  Re-exports from [`@typescript-eslint/parser`].

## Examples

### Node.js Project

Using the recommended configuration for Node.js projects:

<!-- prettier-ignore -->
```ts
import { configs, globals } from '@simbo/eslint-config';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
  globalIgnores(['**/dist/', '**/coverage/']),
  {
    // Set up language options for TypeScript with globals for Node.js.
    languageOptions: {
      globals: { ...globals.node },
      parserOptions: {
        project: ['./tsconfig.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    // Extend the recommended Node.js configuration.
    extends: [configs.node.recommended],
    rules: {
      // Your rule overrides can be added here.
    },
  },
  // Additional configurations can be added here.
]);
```

### Browser Project

Using the recommended configuration for browser projects:

<!-- prettier-ignore -->
```ts
import { configs, globals } from '@simbo/eslint-config';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
  globalIgnores(['**/dist/', '**/coverage/']),
  {
    // Set up language options for TypeScript with globals for browser.
    languageOptions: {
      globals: { ...globals.browser },
      parserOptions: {
        project: ['./tsconfig.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    // Extend the recommended browser configuration.
    extends: [configs.browser.recommended],
    rules: {
      // Your rule overrides can be added here.
    },
  },
  // Additional configurations can be added here.
]);
```

### Universal Project

Using the recommended configuration for projects that run in Node.js and in
browsers, together with `@simbo/tsconfig/universal`:

<!-- prettier-ignore -->
```ts
import { configs, globals } from '@simbo/eslint-config';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
  globalIgnores(['**/dist/', '**/coverage/']),
  {
    // Set up language options for TypeScript with the globals that Node.js and browsers share.
    languageOptions: {
      globals: { ...globals['shared-node-browser'] },
      parserOptions: {
        project: ['./tsconfig.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    // Extend the recommended universal configuration.
    extends: [configs.universal.recommended],
    rules: {
      // Your rule overrides can be added here.
    },
  },
  // Additional configurations can be added here.
]);
```

### Combined Configuration Supersets

In this example, we create a combined configuration for a browser environment
with support for JavaScript, TypeScript, and Prettier.

<!-- prettier-ignore -->
```ts
import { eslintJsConfigs } from '@simbo/eslint-config/eslint-js';
import { typescriptEslintConfigs } from '@simbo/eslint-config/typescript-eslint';
import { prettierConfigs } from '@simbo/eslint-config/prettier';
import { globals } from '@simbo/eslint-config';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
  globalIgnores(['**/dist/', '**/coverage/']),
  {
    // Set up language options for TypeScript with globals for browser.
    languageOptions: {
      globals: { ...globals.browser },
      parserOptions: {
        project: ['./tsconfig.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    // Extend combinable configuration supersets for browser.
    extends: [
      eslintJsConfigs.browser.recommended,
      typescriptEslintConfigs.browser.recommended,
      prettierConfigs.browser.recommended,
    ],
    rules: {
      // Your rule overrides can be added here.
    },
  },
  // Additional configurations can be added here.
]);
```

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2025/)

[ESLint]: https://eslint.org/
[`no-restricted-globals`]: https://eslint.org/docs/rules/no-restricted-globals
[`no-restricted-syntax`]: https://eslint.org/docs/rules/no-restricted-syntax
[`@simbo/eslint-config`]: https://npmjs.com/package/@simbo/eslint-config
[`@eslint/js`]: https://npmjs.com/package/@eslint/js
[`@eslint/config-inspector`]: https://npmjs.com/package/@eslint/config-inspector
[`typescript-eslint`]: https://npmjs.com/package/typescript-eslint
[`@typescript-eslint/parser`]:
  https://npmjs.com/package/@typescript-eslint/parser
[`eslint-plugin-unicorn`]: https://npmjs.com/package/eslint-plugin-unicorn
[`eslint-plugin-n`]: https://npmjs.com/package/eslint-plugin-n
[`eslint-plugin-jsdoc`]: https://npmjs.com/package/eslint-plugin-jsdoc
[`eslint-config-prettier`]: https://npmjs.com/package/eslint-config-prettier
[`globals`]: https://npmjs.com/package/globals
[API reference]: https://simbo.de/packages/modules/_simbo_eslint-config/
[`ConfigsRecord`]:
  https://simbo.de/packages/interfaces/_simbo_eslint-config..ConfigsRecord/
[`eslintJsConfigs`]:
  https://simbo.de/packages/variables/_simbo_eslint-config.eslint-js.eslintJsConfigs/
[`typescriptEslintConfigs`]:
  https://simbo.de/packages/variables/_simbo_eslint-config.typescript-eslint.typescriptEslintConfigs/
[`unicornConfigs`]:
  https://simbo.de/packages/variables/_simbo_eslint-config.unicorn.unicornConfigs/
[`jsdocConfigs`]:
  https://simbo.de/packages/variables/_simbo_eslint-config.jsdoc.jsdocConfigs/
[`nConfigs`]:
  https://simbo.de/packages/variables/_simbo_eslint-config.n.nConfigs/
[`prettierConfigs`]:
  https://simbo.de/packages/variables/_simbo_eslint-config.prettier.prettierConfigs/
[`testingConfigs`]:
  https://simbo.de/packages/variables/_simbo_eslint-config.testing.testingConfigs/
[`noRestrictedGlobalsRule`]:
  https://simbo.de/packages/functions/_simbo_eslint-config..noRestrictedGlobalsRule/
[`setRulesToOff`]:
  https://simbo.de/packages/functions/_simbo_eslint-config..setRulesToOff/
