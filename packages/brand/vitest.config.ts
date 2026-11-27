import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: [
      'lib/**/*.test.ts',
      'graphics/source/**/*.test.ts',
      'avatar/source/**/*.test.ts',
      'bots/source/**/*.test.ts',
      'artwork/source/**/*.test.ts',
      'kit/**/*.test.ts',
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'html', 'lcov'],
      include: [
        'lib/**/*.ts',
        'graphics/source/**/*.ts',
        'avatar/source/**/*.ts',
        'bots/source/**/*.ts',
        'artwork/source/**/*.ts',
        'kit/**/*.ts',
      ],
      exclude: ['**/*.test.ts'],
      thresholds: { lines: 90, statements: 90, functions: 90, branches: 90 },
    },
  },
});
