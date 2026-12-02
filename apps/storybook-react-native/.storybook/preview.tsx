import gaegu400Css from '@fontsource/gaegu/400.css?inline';
import gaegu700Css from '@fontsource/gaegu/700.css?inline';
import notoSansKrCss from '@fontsource-variable/noto-sans-kr/wght.css?inline';
import { darkTheme, lightTheme, ThemeProvider } from '@ghds/react-native/theme';
import type { Decorator, Preview } from '@storybook/react';
import { View } from 'react-native';
import { aliasFontFaces, loadRnWebFonts, RN_WEB_FONT_ALIASES } from '../src/webFonts';
import { pinClock } from './pinClock';
import { waitForDomToSettle } from './waitForDomToSettle';

// GHD-86: self-hosted web fonts (Fontsource), registered under the
// weight-specific family names the RN theme uses (`NotoSansKR-Medium`,
// `Gaegu-Bold`, ...) instead of the Fontsource names (`Noto Sans KR Variable`).
// Without them Korean text renders no glyphs and Latin text falls back to serif.
const registerRnWebFonts = (): void => {
  if (document.getElementById('ghds-rn-web-fonts')) {
    return;
  }
  const style = document.createElement('style');
  style.id = 'ghds-rn-web-fonts';
  style.textContent = [
    aliasFontFaces(notoSansKrCss, RN_WEB_FONT_ALIASES.notoSansKr),
    aliasFontFaces(gaegu400Css, RN_WEB_FONT_ALIASES.gaegu400),
    aliasFontFaces(gaegu700Css, RN_WEB_FONT_ALIASES.gaegu700),
  ].join('\n');
  document.head.appendChild(style);
};
registerRnWebFonts();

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
 * Global theme switcher. `@ghds/react-native` ships both light and dark Restyle
 * themes (built from `@ghds/tokens`); the app picks one — here a Storybook
 * toolbar control does.
 */
const withTheme: Decorator = (Story, context) => {
  hideCaretUnderStorycap();
  const theme = context.globals.theme === 'dark' ? darkTheme : lightTheme;
  return (
    <ThemeProvider theme={theme}>
      <View style={{ padding: 24, backgroundColor: theme.colors.bgCanvas }}>
        <Story />
      </View>
    </ThemeProvider>
  );
};

const preview: Preview = {
  // GHD-106: let measured sketch SVGs land before the a11y addon's axe check.
  afterEach: [() => waitForDomToSettle()],
  // Block every story's first render until the aliased web fonts have loaded.
  // Sketchy components measure their box and redraw when its size changes, so
  // a font that swaps in after first paint would make captures differ run to
  // run even with a pinned seed. `document.fonts.ready` alone is not enough:
  // `@font-face` faces load lazily, and before the story renders no text uses
  // them yet, so it resolves at once. `loadRnWebFonts` requests each face.
  loaders: [
    async () => {
      await loadRnWebFonts(document.fonts);
      return { fontsReady: true };
    },
  ],
  parameters: {
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
    a11y: { test: 'error' },
  },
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
  decorators: [withTheme],
};

export default preview;
