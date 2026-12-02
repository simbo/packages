export { configSchema, validateConfig } from './config-schema.js';
export { formatLibs } from './expected-targets.js';
export { loadConfig } from './load-config.js';
export { DEFAULT_PRESETS, optionsSchema, validateOptions } from './options-schema.js';
export { platformCheck } from './platform-check.js';
export type * from './platform-check.types.js';
export { ConfigError } from '@simbo/yaml-config';
export type { ConfigErrorDetails } from '@simbo/yaml-config';
export { formatTarget } from './typescript-libs.js';
