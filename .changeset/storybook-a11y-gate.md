---
'storybook-react': patch
'@ghds/storybook-web-components': patch
'@ghds/storybook-react-native': patch
---

Make axe violations fail `pnpm test:storybook` (GHD-106). Each `vitest.setup.ts` passed the preview annotations before the a11y addon's. Composed annotations keep the last value, so the addon's `a11y.test: 'todo'` overrode the preview's `'error'`, and violations were only reported as warnings. The addon annotations now come first, as the addon-a11y docs show, and the setup throws if `a11y.test` does not resolve to `'error'`. Each preview also waits for the story's DOM to settle before the axe check, because measured sketch SVGs arrive a frame or more after the first render. axe-core 4.12 sorts a React sketch fill behind the page background, so it measures text on a fill against the page. For text drawn directly on a region (solid) sketch fill, the React preview measures the contrast against the fill itself and lets that decide axe's color-contrast result. `@ghds/tokens` also validates every default pairing. Content with its own background inside a filled host is still measured by axe.
