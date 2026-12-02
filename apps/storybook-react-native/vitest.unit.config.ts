import { defineConfig } from 'vitest/config';

// Node unit tests (`pnpm test`). Story tests run in the browser through
// vitest.config.ts (`pnpm test-storybook`).
export default defineConfig({
  test: {
    name: 'unit',
    environment: 'node',
    include: ['src/**/*.test.ts', '.storybook/**/*.test.ts'],
  },
});
