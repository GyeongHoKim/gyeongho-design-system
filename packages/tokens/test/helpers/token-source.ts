import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src');

export const THEMES = ['light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

/** Dot path of every source token mapped to its raw `$value`. */
export type TokenMap = Map<string, unknown>;

const REFERENCE = /\{([^}]+)\}/g;
const WHOLE_REFERENCE = /^\{([^}]+)\}$/;

function flatten(node: unknown, prefix: string, out: TokenMap): void {
  if (typeof node !== 'object' || node === null) {
    return;
  }
  if ('$value' in node) {
    out.set(prefix, node.$value);
    return;
  }
  for (const [key, child] of Object.entries(node)) {
    if (!key.startsWith('$')) {
      flatten(child, prefix ? `${prefix}.${key}` : key, out);
    }
  }
}

/** The JSON files directly under `src/<dir>`, as paths relative to `src`. */
export function sourceFiles(dir: string): string[] {
  return readdirSync(path.join(SRC, dir))
    .filter((name) => name.endsWith('.json'))
    .map((name) => path.join(dir, name));
}

/** Flattens the given `src`-relative files into one map; a later file overrides an earlier one. */
export function loadFiles(files: readonly string[]): TokenMap {
  const map: TokenMap = new Map();
  for (const file of files) {
    flatten(JSON.parse(readFileSync(path.join(SRC, file), 'utf8')), '', map);
  }
  return map;
}

/** Every token one theme builds from, in the order style-dictionary.config.js reads them. */
export function loadTheme(theme: Theme): TokenMap {
  return loadFiles([
    ...sourceFiles('ref'),
    path.join('sys', '_shared.json'),
    path.join('sys', `${theme}.json`),
    ...sourceFiles('comp'),
  ]);
}

/** The token paths a value points at, including references inside a composite string. */
export function referencesIn(value: unknown): string[] {
  if (typeof value !== 'string') {
    return [];
  }
  return [...value.matchAll(REFERENCE)].map((match) => match[1] as string);
}

/** Follows whole-value aliases down to the literal a token ends up with. */
export function resolve(tokenPath: string, map: TokenMap, seen = new Set<string>()): string {
  if (seen.has(tokenPath)) {
    throw new Error(`circular reference at ${tokenPath}`);
  }
  seen.add(tokenPath);
  if (!map.has(tokenPath)) {
    throw new Error(`missing token ${tokenPath}`);
  }
  const value = map.get(tokenPath);
  const alias = typeof value === 'string' ? WHOLE_REFERENCE.exec(value) : null;
  return alias ? resolve(alias[1] as string, map, seen) : String(value);
}

function channel(srgb: number): number {
  const c = srgb / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function rgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '');
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ];
}

function luminance(hex: string): number {
  const [r, g, b] = rgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG 2.1 contrast ratio of two `#rrggbb` colours. */
export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}
