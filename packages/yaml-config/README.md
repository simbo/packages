# YAML Config

📦 [**`@simbo/yaml-config`**](https://npmjs.com/package/@simbo/yaml-config)

Load a YAML configuration file from fixed places in a directory and validate it
with a zod schema.

Made for command line tools and libraries whose configuration is data: one file
in a known place, or one file given by the user, never a search up the directory
tree or a configuration written in JavaScript or TypeScript.

## Features

- Loads the first existing file of a list of search places in a directory, or a
  file given by the caller

- Accepts only `.yml` and `.yaml` files, whatever the case of the extension

- Parses with [`yaml`](https://eemeli.org/yaml/), so that a file without
  content, such as one with only comments, is an empty configuration and the
  schema applies its defaults

- Resolves merge keys (`<<`) and never prints parser warnings

- Validates with a zod schema and returns the typed result

- Fails with a `ConfigError` that holds the path of the file and the parse or
  validation error as `cause`

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`.

## Installation

Install `@simbo/yaml-config` and `zod` from the npm registry:

```bash
npm i @simbo/yaml-config zod
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_yaml-config/).

```ts
import { ConfigError, loadYamlConfig } from '@simbo/yaml-config';
import { z } from 'zod';

const schema = z.object({
  include: z.array(z.string()).default(['src']),
  strict: z.boolean().default(false),
});

const loaded = await loadYamlConfig({
  schema,
  cwd: '/path/to/project',
  searchPlaces: ['my-tool.config.yml', 'my-tool.config.yaml'],
});

// Without a configuration file, the caller decides what happens.
const config = loaded?.config ?? schema.parse({});
```

`loadYamlConfig()` resolves to the validated configuration and its path relative
to `cwd`, such as `./my-tool.config.yml`, or to `undefined` if none of the
search places exists.

### Options

| Option         | Description                                                                         | Default         |
| -------------- | ----------------------------------------------------------------------------------- | --------------- |
| `schema`       | The zod schema that validates the parsed configuration.                             | required        |
| `cwd`          | The directory to search, and the base of a relative `file`.                         | `process.cwd()` |
| `file`         | A file to load instead of searching; it must be a `.yml` or `.yaml` file and exist. | none            |
| `searchPlaces` | The paths searched relative to `cwd`, in this order, without a `file`.              | `[]`            |

### Errors

`loadYamlConfig()` rejects with a `ConfigError` if a given `file` is not a YAML
file or does not exist, or if the file cannot be read, parsed, or validated. The
message contains the path, and `path` holds it relative to `cwd`.

A file that cannot be read fails with "Failed to read the config file", one that
cannot be parsed or validated with "Failed to parse the config file". `cause`
holds the original error, such as a `YAMLParseError` with the position of the
problem. For an invalid configuration, `cause` holds a `ValidationError` from
`zod-validation-error` with a readable message.

```ts
try {
  await loadYamlConfig({ schema, file: 'config/my-tool.yml' });
} catch (error) {
  if (error instanceof ConfigError) {
    console.error(error.message, error.cause);
  }
}
```

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
