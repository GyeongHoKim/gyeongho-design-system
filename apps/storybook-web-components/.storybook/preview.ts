import '@ghds/tokens/css';
// Self-hosted web fonts (Fontsource) — see the website Fonts guide.
import '@fontsource/gochi-hand/400.css';
import '@fontsource/gaegu/400.css';
import '@fontsource-variable/nunito-sans/wght.css';
import '@fontsource-variable/noto-sans-kr/wght.css';
import '@fontsource/pretendard/400.css';
import '@fontsource/pretendard/500.css';
import '@fontsource/pretendard/700.css';
import type { Preview } from '@storybook/web-components';
import { pinClock } from './pinClock';
import { waitForDomToSettle } from './waitForDomToSettle';

// True when a browser-automation tool (storycap's puppeteer, Playwright) drives
// the page. Do NOT detect storycap by `window.emitCapture` (what storycap's own
// `isScreenshot()` checks): storycap loads iframe.html first and only then
// exposes `emitCapture`, and it switches stories without reloading, so this
// module-level check runs before the function exists and is always false
// (GHD-84). `navigator.webdriver` is already true when this module evaluates.
const isAutomated = (): boolean => typeof navigator !== 'undefined' && navigator.webdriver === true;

// GHD-45: pin the sketch PRNG seed under automation so the hand-drawn geometry
// is byte-deterministic across visual-regression runs — otherwise every run
// re-rolls the random seed and reports a false visual diff. Key mirrors
// `DETERMINISTIC_SEED_GLOBAL` in @ghds/sketch-core; manual dev stays random.
if (isAutomated()) {
  (globalThis as Record<string, unknown>).__GHDS_SKETCH_SEED__ = 0x5eed;
}

// GHD-105: start the clock at a fixed date under automation, so Calendar,
// DatePicker and stories that pass `new Date()` show the same month, selection
// and today highlight on every run. The date is built in local time at noon, so
// it is January 15 in any runner time zone. Manual dev keeps the real date.
if (isAutomated()) {
  pinClock(new Date(2026, 0, 15, 12, 0, 0));
}

// GHD-84: hide the text caret in storycap captures. It blinks on its own timer,
// so typing-interaction stories capture it on some runs and not others. Called
// from the theme decorator, i.e. at render time, when storycap has already
// exposed `emitCapture` — so it applies to snapshots only and leaves the Vitest
// browser runs (also `navigator.webdriver`) untouched. The global selector does
// not pierce shadow roots, so gh-input/gh-textarea (which set their own
// `caret-color` on the inner control) are reached through their `input` part.
const hideCaretUnderStorycap = (): void => {
  if (!('emitCapture' in window) || document.getElementById('ghds-vrt-hide-caret')) {
    return;
  }
  const style = document.createElement('style');
  style.id = 'ghds-vrt-hide-caret';
  style.textContent = [
    '*, *::before, *::after { caret-color: transparent !important; }',
    'gh-input::part(input), gh-textarea::part(input) { caret-color: transparent !important; }',
  ].join('\n');
  document.head.appendChild(style);
};

/**
 * Dark mode is a pure CSS-variable override. The decorator below sets
 * `data-theme` on <html>, exactly as a real consumer would, and the token
 * stylesheet swaps every `--sys-*` value — no component re-render needed.
 */
const preview: Preview = {
  // GHD-106: let measured sketch SVGs land before the a11y addon's axe check.
  afterEach: [() => waitForDomToSettle()],
  // Block every story's first render on web font load. Sketchy components measure
  // their box via ResizeObserver and redraw only when that size changes — if a
  // custom font (esp. the variable fonts) swaps in *after* first paint, the reflow
  // regenerates the hand-drawn geometry at a slightly different size, producing a
  // capture that differs run-to-run even with a pinned seed. Waiting here means the
  // font is already final before any component measures itself.
  loaders: [async () => ({ fontsReady: await document.fonts.ready.then(() => true) })],
  parameters: {
    controls: {
      matchers: { color: /(background|color)$/i, date: /Date$/i },
    },
    a11y: { test: 'error' },
  },
  globalTypes: {
    theme: {
      description: 'GHDS color theme',
      defaultValue: 'light',
      toolbar: {
        title: 'Theme',
        icon: 'paintbrush',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  decorators: [
    (story, context) => {
      hideCaretUnderStorycap();
      const theme = context.globals.theme === 'dark' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', theme);
      return story();
    },
  ],
};

export default preview;
