import '@ghds/tokens/css';
// Self-hosted web fonts (Fontsource) — see the website Fonts guide.
import '@fontsource/gochi-hand/400.css';
import '@fontsource/gaegu/400.css';
import '@fontsource-variable/nunito-sans/wght.css';
import '@fontsource-variable/noto-sans-kr/wght.css';
import '@fontsource/pretendard/400.css';
import '@fontsource/pretendard/500.css';
import '@fontsource/pretendard/700.css';
import type { Decorator, Preview } from '@storybook/react-vite';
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
// browser runs (also `navigator.webdriver`) untouched. Shadow-DOM inputs that
// set their own `caret-color` (gh-input, gh-textarea) are not reached by this.
const hideCaretUnderStorycap = (): void => {
  if (!('emitCapture' in window) || document.getElementById('ghds-vrt-hide-caret')) {
    return;
  }
  const style = document.createElement('style');
  style.id = 'ghds-vrt-hide-caret';
  style.textContent = '*, *::before, *::after { caret-color: transparent !important; }';
  document.head.appendChild(style);
};

/**
 * Wraps every story in a themed surface. The `data-theme` attribute drives the
 * CSS variables emitted by `@ghds/tokens/css`, so switching the Theme toolbar
 * re-colors the sketchy components live (they consume `var(--…)` tokens).
 */
const withTheme: Decorator = (Story, context) => {
  hideCaretUnderStorycap();
  const theme = context.globals.theme === 'dark' ? 'dark' : 'light';
  return (
    <div
      data-theme={theme}
      style={{
        background: 'var(--sys-color-bg-canvas)',
        color: 'var(--sys-color-text-primary)',
        padding: 'var(--sys-spacing-xl)',
        minHeight: '100vh',
      }}
    >
      <Story />
    </div>
  );
};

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
  decorators: [withTheme],
  globalTypes: {
    theme: {
      description: 'GHDS color scheme',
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
  parameters: {
    controls: {
      matchers: { color: /(background|color)$/i, date: /Date$/i },
    },
    a11y: {
      test: 'error',
      config: {
        rules: [
          {
            // GHD-106: axe-core 4.12 sorts a sketch fill (a `z-index: -1` SVG in a
            // stacking-context host) behind the page background, so it measures text
            // on a fill against the page: white on #faf9f7, a false 1.05:1. Skip
            // color-contrast inside a filled host only (the attribute is
            // SKETCH_FILL_HOST_ATTRIBUTE in @ghds/react's SketchSurface). Every
            // text/fill pairing there is validated in @ghds/tokens (COMP_PAIRS)
            // instead, and every other axe rule still runs.
            id: 'color-contrast',
            selector: ':not([data-ghds-sketch-fill]):not([data-ghds-sketch-fill] *)',
          },
        ],
      },
    },
  },
};

export default preview;
