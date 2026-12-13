import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['{src,tests}/**/*.test.ts'],
    // Each test creates real Git repositories and runs Git many times, which is slow on a loaded machine.
    testTimeout: 20_000,
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'html', 'lcov'],
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.{type,types,interface,interfaces,enum}.ts', 'src/**/index.ts'],
    },
  },
});
