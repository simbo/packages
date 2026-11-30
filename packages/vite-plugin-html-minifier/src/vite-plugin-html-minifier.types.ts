import type { Options } from 'html-minifier-terser';

/**
 * html-minifier-terser options, applied directly over the plugin's four defaults.
 * CSS and JavaScript minification remain disabled unless explicitly enabled.
 * See the engine's option reference for parser and whitespace tradeoffs.
 */
export type HtmlMinifierPluginOptions = Options;
