import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['{src,tests}/**/*.test.ts'],
    // The tests and their hooks create real Git repositories and run Git many times, which is slow while
    // other test runs load the machine.
    testTimeout: 20_000,
    hookTimeout: 20_000,
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'html', 'lcov'],
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.{type,types,interface,interfaces,enum}.ts', 'src/**/index.ts'],
    },
  },
});
