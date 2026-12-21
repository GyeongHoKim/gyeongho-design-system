// Pure value and output helpers for the Style Dictionary build in
// `style-dictionary.config.js`. They live here, apart from the build that
// rewrites `dist/`, so the test suite can import them.

import { readFileSync } from 'node:fs';

/** Build a nested plain object of resolved values keyed by each token's semantic path. */
export function buildNested(allTokens) {
  const root = {};
  for (const token of allTokens) {
    const segs = token.path;
    let node = root;
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      if (i === segs.length - 1) {
        node[seg] = token.$value;
      } else {
        node[seg] ??= {};
        node = node[seg];
      }
    }
  }
  return root;
}

/** Render a nested value object as a precise TypeScript literal type. */
export function toDts(value, indent = '  ') {
  if (value === null || typeof value !== 'object') {
    return typeof value === 'number' ? String(value) : JSON.stringify(value);
  }
  const next = `${indent}  `;
  const entries = Object.entries(value).map(
    ([key, child]) => `${next}readonly ${JSON.stringify(key)}: ${toDts(child, next)};`,
  );
  return `{\n${entries.join('\n')}\n${indent}}`;
}

/** Strip a length/duration unit (`16px` → 16, `200ms` → 200); pass through otherwise. */
export function rnNumber(value) {
  const px = /^(-?\d*\.?\d+)px$/.exec(value);
  if (px) return Number(px[1]);
  const ms = /^(-?\d*\.?\d+)ms$/.exec(value);
  if (ms) return Number(ms[1]);
  return value;
}

/**
 * Convert a CSS `box-shadow` string into the props RN reads: `shadow*` on iOS,
 * `elevation` on Android. Input shape: `<x> <y> <blur> <spread> rgba(r, g, b, a)`.
 */
export function rnShadow(value) {
  const rgba = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)/.exec(value);
  const lengths = value
    .replace(/rgba?\([^)]*\)/, '')
    .trim()
    .split(/\s+/)
    .map((part) => rnNumber(part));
  const [x = 0, y = 0, blur = 0] = lengths;
  const toHex = (n) => Number(n).toString(16).padStart(2, '0');
  const shadowColor = rgba ? `#${toHex(rgba[1])}${toHex(rgba[2])}${toHex(rgba[3])}` : '#000000';
  const shadowOpacity = rgba?.[4] !== undefined ? Number(rgba[4]) : 1;
  return {
    shadowColor,
    shadowOffset: { width: x, height: y },
    shadowOpacity,
    shadowRadius: blur,
    elevation: Math.round(blur),
  };
}

/**
 * The single RN face that replaces each web font stack. RN cannot fall back
 * from one family to another per glyph, so every face has to cover both Latin
 * and Korean:
 *
 *   sketch → Gaegu
 *   sans   → Noto Sans KR (the Pretendard fontsource package ships Latin only)
 *   mono   → Menlo on iOS, the `monospace` system face on Android, which has no Menlo
 *
 * Each weight gets its own family name, so the RN theme never needs
 * `fontWeight` to pick a face. That matters on Android, which looks for
 * `<name>_bold.ttf` when a custom font is asked for bold; the theme leaves
 * `fontWeight` out on native platforms.
 *
 * `faces` lists the files each face ships, and `ios` / `android` replace it
 * when the platforms differ. A weight a face lacks resolves to the nearest
 * file with the CSS font-matching rule, so a new `ref.fontWeight` never yields
 * a missing name. A stack missing from this map uses its first family name for
 * every platform and weight.
 */
const RN_FONT_FACES_BY_STACK = {
  sketch: { faces: { 400: 'Gaegu-Regular', 700: 'Gaegu-Bold' } },
  sans: {
    faces: { 400: 'NotoSansKR-Regular', 500: 'NotoSansKR-Medium', 700: 'NotoSansKR-Bold' },
  },
  mono: {
    ios: { 400: 'Menlo-Regular', 700: 'Menlo-Bold' },
    android: { 400: 'monospace' },
  },
};

const SOURCE_TYPOGRAPHY = JSON.parse(
  readFileSync(new URL('../src/ref/typography.json', import.meta.url), 'utf8'),
).ref;
const SOURCE_FONT_STACKS = SOURCE_TYPOGRAPHY.fontFamily;
const RN_FONT_WEIGHTS = Object.entries(SOURCE_TYPOGRAPHY.fontWeight)
  .filter(([key]) => !key.startsWith('$'))
  .map(([, token]) => Number(token.$value))
  .sort((a, b) => a - b);

/**
 * Pick the available weight for a requested one with the CSS font-matching
 * rule: 400 tries 500 first and 500 tries 400 first; then weights up to 500
 * prefer lighter faces and weights above 500 prefer heavier faces.
 */
export function nearestWeight(requested, available) {
  if (available.includes(requested)) return requested;
  if (requested === 400 && available.includes(500)) return 500;
  if (requested === 500 && available.includes(400)) return 400;
  const lighter = available.filter((w) => w < requested).sort((a, b) => b - a);
  const heavier = available.filter((w) => w > requested).sort((a, b) => a - b);
  return requested <= 500 ? (lighter[0] ?? heavier[0]) : (heavier[0] ?? lighter[0]);
}

/** Expand a `{ weight: family }` file list to every `ref.fontWeight` value. */
function rnWeightTable(faces, label) {
  const available = Object.keys(faces).map(Number);
  if (available.length === 0) throw new Error(`RN font map: ${label} lists no faces`);
  return Object.fromEntries(
    RN_FONT_WEIGHTS.map((weight) => [String(weight), faces[nearestWeight(weight, available)]]),
  );
}

/** Expand a stack's face entry to the emitted `{ ios, android }` face table. */
function rnFaceTable(entry, label) {
  const ios = entry.ios ?? entry.faces;
  const android = entry.android ?? entry.faces;
  if (!ios || !android) throw new Error(`RN font map: ${label} needs faces or ios + android`);
  return {
    ios: rnWeightTable(ios, `${label}.ios`),
    android: rnWeightTable(android, `${label}.android`),
  };
}

// Keyed by the stack's source value, because the transform only sees resolved
// values. Checked against `src/ref/typography.json` here so a stack edit fails
// the build instead of quietly falling back.
const RN_FONT_FAMILY_MAP = new Map();
for (const [stack, entry] of Object.entries(RN_FONT_FACES_BY_STACK)) {
  const value = SOURCE_FONT_STACKS[stack]?.$value;
  if (typeof value !== 'string') {
    throw new Error(`RN font map: ref.fontFamily.${stack} is missing from typography.json`);
  }
  // Two stacks with the same value cannot map to different RN faces. Fail the
  // build instead of letting one mapping silently overwrite the other.
  const table = rnFaceTable(entry, stack);
  const existing = RN_FONT_FAMILY_MAP.get(value);
  if (existing !== undefined && JSON.stringify(existing) !== JSON.stringify(table)) {
    throw new Error(
      `RN font map: ref.fontFamily.${stack} has the same value as another stack but maps to different RN faces`,
    );
  }
  RN_FONT_FAMILY_MAP.set(value, table);
}

/** Convert a CSS font stack into the RN `{ ios, android }` weight → family table. */
export function rnFontFamily(value) {
  const mapped = RN_FONT_FAMILY_MAP.get(value);
  if (mapped) return structuredClone(mapped);
  const quoted = /'([^']+)'/.exec(value);
  const family = quoted ? quoted[1] : value.split(',')[0].trim();
  return rnFaceTable({ faces: { 400: family } }, value);
}

/**
 * A token's CSS value with `{a.b.c}` aliases kept as `var(--a-b-c)`. A live
 * alias lets a consumer override one `--sys-*` or `--ref-*` property and
 * re-theme every token that points at it, without touching component code.
 * Each `{…}` in a composite value such as a shadow is swapped on its own.
 */
export function cssValue(token) {
  const original = token.original?.$value;
  if (typeof original === 'string' && original.includes('{')) {
    return original.replace(/\{([^}]+)\}/g, (_, ref) => `var(--${ref.split('.').join('-')})`);
  }
  return token.$value;
}

/** Inner `--var: value;` lines of a generated single-selector CSS block. */
export function cssBody(css) {
  return css.slice(css.indexOf('{') + 1, css.lastIndexOf('}')).replace(/^\n+|\n+$/g, '');
}
