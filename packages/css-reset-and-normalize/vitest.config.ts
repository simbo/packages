import { defineConfig } from 'vitest/config';

// The tests build the stylesheets and compile them with Sass in Node.js; they need no DOM.
export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['{scripts,tests}/**/*.test.ts'],
  },
});
