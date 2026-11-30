import type { ConfigureOptions, Environment } from 'nunjucks';

/**
 * Inputs for rendering Nunjucks expressions and template files during Vite processing.
 */
export interface NunjucksPluginOptions {
  /**
   * Overrides Nunjucks defaults: escape HTML, reject undefined output, trim block
   * whitespace, and read included templates without caching their compiled form.
   */
  options?: ConfigureOptions;

  /**
   * Registers filters, globals or extensions on each new render environment.
   * Called before compilation; thrown errors reject the HTML transform.
   * Use Nunjucks' callback API when registering asynchronous filters.
   */
  configureEnvironment?: (environment: Environment) => void | Promise<void>;

  /**
   * Variables available to every HTML entry. An object under a page basename adds
   * or overrides variables for that page, e.g. 'index.html': { title: 'Home' }.
   * Matching uses the basename only, so pages in different folders with the same
   * filename share these overrides.
   */
  locals?: Record<string, unknown>;
}
