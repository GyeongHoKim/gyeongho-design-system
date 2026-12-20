import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadFiles, loadTheme, resolve, sourceFiles } from './helpers/token-source.js';

// GHD-137: browsers repaint text and backgrounds in high contrast mode (forced
// colors), but not SVG `fill` and `stroke`. `src/forcedColors` gives every colour
// token a CSS system colour, so the hand-drawn SVGs follow the user's palette too.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const forced = loadFiles(sourceFiles('forcedColors'));
const light = loadTheme('light');

/** The forced-colors layer on top of the normal tokens, as the CSS cascade applies it. */
const cascade = new Map([...light, ...forced]);

function resolveForced(token: string): string {
  return resolve(token, cascade);
}

// https://www.w3.org/TR/css-color-4/#css-system-colors — the ones GHDS uses.
const SYSTEM_COLORS = [
  'Canvas',
  'CanvasText',
  'GrayText',
  'Highlight',
  'HighlightText',
  'LinkText',
];

/** Foregrounds the user's palette keeps readable on each background. */
const READABLE_ON: Record<string, string[]> = {
  Canvas: ['CanvasText', 'GrayText', 'LinkText'],
  Highlight: ['HighlightText'],
};

describe('forced-colors tokens', () => {
  // Chart series must stay apart from each other, which six system colours cannot
  // do. The scrim behind a dialog stays a dark layer.
  const KEPT = /^sys\.color\.(chart\.|bg\.overlay$)/;

  for (const token of [...light.keys()].filter((key) => key.startsWith('sys.color.'))) {
    if (KEPT.test(token)) {
      it(`keeps ${token}`, () => expect(forced.has(token)).toBe(false));
    } else {
      it(`gives ${token} a system colour`, () =>
        expect(SYSTEM_COLORS).toContain(resolveForced(token)));
    }
  }

  it('overrides only tokens that exist', () => {
    const unknown = [...forced.keys()].filter((key) => !key.startsWith('ref.') && !light.has(key));
    expect(unknown).toEqual([]);
  });

  it('follows the tiers: comp → sys → ref → literal', () => {
    const below: Record<string, RegExp> = {
      comp: /^\{sys\./,
      sys: /^\{ref\.systemColor\./,
      ref: /^[A-Za-z]+$/,
    };
    for (const [token, value] of forced) {
      expect(String(value), token).toMatch(below[token.split('.')[0] as string] as RegExp);
    }
  });
});

describe('forced-colors pairings', () => {
  const pairs: ReadonlyArray<readonly [fg: string, bg: string]> = [
    ['button.text.primary', 'button.bg.primary.default'],
    ['button.text.primary', 'button.bg.primary.hover'],
    ['button.text.primary', 'button.bg.primary.active'],
    ['button.text.danger', 'button.bg.danger.default'],
    ['button.text.danger', 'button.bg.danger.hover'],
    ['button.text.danger', 'button.bg.danger.active'],
    ['button.text.neutral', 'button.bg.neutral.hover'],
    ['button.text.disabled', 'button.bg.primary.disabled'],
    ['toggle.text.default', 'toggle.bg.default'],
    ['toggle.text.pressed', 'toggle.bg.pressed'],
    ['badge.text.neutral', 'badge.bg.neutral'],
    ['badge.text.primary', 'badge.bg.primary'],
    ['badge.text.success', 'badge.bg.success'],
    ['badge.text.warning', 'badge.bg.warning'],
    ['badge.text.danger', 'badge.bg.danger'],
    ['badge.text.info', 'badge.bg.info'],
    ['bubble.text.received', 'bubble.bg.received'],
    ['bubble.text.sent', 'bubble.bg.sent'],
    ['pagination.item.text.default', 'pagination.item.bg.default'],
    ['pagination.item.text.selected', 'pagination.item.bg.selected'],
    ['pagination.item.text.disabled', 'pagination.item.bg.disabled'],
    ['checkbox.mark', 'checkbox.bg.checked.default'],
    ['checkbox.mark', 'checkbox.bg.checked.hover'],
    ['switch.thumb.color.default', 'switch.bg.off.default'],
    ['switch.thumb.color.checked', 'switch.bg.on.default'],
    ['switch.thumb.color.disabled', 'switch.bg.off.disabled'],
    ['switch.thumb.color.disabled', 'switch.bg.on.disabled'],
    ['calendar.cell.selectedText', 'calendar.cell.selected'],
    ['select.option.text.default', 'select.option.bg.highlighted'],
    ['select.option.text.selected', 'select.option.bg.selected'],
    ['select.option.text.selected', 'select.option.bg.selectedHover'],
    ['combobox.option.text.selected', 'combobox.option.bg.selected'],
  ];

  for (const [fg, bg] of pairs) {
    it(`${fg} is readable on ${bg}`, () => {
      expect(READABLE_ON[resolveForced(`comp.${bg}`)]).toContain(resolveForced(`comp.${fg}`));
    });
  }
});

// The light paper tones of a Marker would all be the page colour.
describe('forced-colors marker', () => {
  for (const variant of ['default', 'success', 'info', 'danger']) {
    it(`the ${variant} highlight stays visible`, () => {
      expect(resolveForced(`comp.marker.color.${variant}`)).toBe('Highlight');
    });
  }
});

describe('forced-colors build output', () => {
  const dist = (file: string) => readFileSync(path.join(ROOT, 'dist', file), 'utf8');

  it('ends variables.css with a block that beats every theme block', () => {
    const block = dist('css/variables.css').split('@media (forced-colors: active) {')[1] ?? '';
    expect(block).toContain(':root:root,');
    expect(block).toContain('[data-theme][data-theme] {');
    expect(block).toContain('--ref-systemColor-canvas: Canvas;');
    expect(block).toContain('--sys-color-bg-canvas: var(--ref-systemColor-canvas);');
    expect(block).not.toContain('@media');
  });

  it('stays out of the JS, React Native and JSON outputs', () => {
    for (const file of [
      'ts/light.js',
      'rn/light.js',
      'json/tokens.json',
      'json/tokens.dark.json',
    ]) {
      expect(dist(file)).not.toContain('systemColor');
    }
  });
});
