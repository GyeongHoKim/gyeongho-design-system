---
'storybook-react': patch
'@ghds/storybook-web-components': patch
'@ghds/storybook-react-native': patch
---

Make axe violations fail `pnpm test:storybook` (GHD-106). Each `vitest.setup.ts` passed the preview annotations before the a11y addon's. Composed annotations keep the last value, so the addon's `a11y.test: 'todo'` overrode the preview's `'error'`, and violations were only reported as warnings. The addon annotations now come first, as the addon-a11y docs show, and the setup throws if `a11y.test` does not resolve to `'error'`. Each preview also waits for the story's DOM to settle before the axe check, because measured sketch SVGs arrive a frame or more after the first render. The React preview skips axe's color-contrast rule inside sketch-filled hosts. axe-core 4.12 sorts the fill behind the page background there, and `@ghds/tokens` validates those pairings instead.
