import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { defineConfig } from 'vitest/config';

const dirname = path.dirname(fileURLToPath(import.meta.url));

// A fresh object per project: vitest writes the project name into each
// instance, so a shared object would give both projects the same name.
const browser = (context = {}) => ({
  enabled: true,
  provider: 'playwright',
  headless: true,
  instances: [{ browser: 'chromium' as const, context }],
});

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [
          storybookTest({
            configDir: path.join(dirname, '.storybook'),
            storybookScript: 'storybook dev -p 6007 --ci',
          }),
        ],
        test: {
          name: 'storybook',
          browser: browser(),
          setupFiles: ['./.storybook/vitest.setup.ts'],
        },
      },
      {
        // Plain browser tests that need Chromium's real accessibility tree (CDP),
        // which story play functions cannot reach.
        test: {
          name: 'a11y-tree',
          browser: browser(),
          include: ['src/**/*.browser.test.ts'],
        },
      },
      {
        // High contrast mode is a setting of the browser context, which a story
        // cannot change (GHD-137). `colorScheme` picks the emulated palette: in the
        // dark one no two text colours are the same.
        test: {
          name: 'forced-colors',
          browser: browser({ forcedColors: 'active', colorScheme: 'dark' }),
          include: ['src/**/*.forced-colors.test.ts'],
        },
      },
    ],
  },
});
