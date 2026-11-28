import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { defineConfig } from 'vitest/config';

const dirname = path.dirname(fileURLToPath(import.meta.url));

// A fresh object per project: vitest writes the project name into each
// instance, so a shared object would give both projects the same name.
const browser = () => ({
  enabled: true,
  provider: 'playwright',
  headless: true,
  instances: [{ browser: 'chromium' as const }],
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
    ],
  },
});
