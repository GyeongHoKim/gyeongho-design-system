import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

/**
 * jsdom resolves neither custom properties nor shadow styles, so these helpers
 * resolve the cascade the browser would for a component's `.sketch-fill` path:
 * the path's `fill` declaration, the host's `--ghds-sketch-fill-color`, then
 * the token custom properties per theme. Used to check what a mark or thumb
 * actually sits on (GHD-97, GHD-98).
 */

export type Theme = 'light' | 'dark';

/** Token custom properties per theme, from the published `@ghds/tokens/css`. */
export const themeVars = (theme: Theme): Map<string, string> => {
  const file = createRequire(import.meta.url).resolve('@ghds/tokens/css');
  const css = readFileSync(file, 'utf8');
  const block = (start: string): string => {
    const from = css.indexOf(start);
    if (from < 0) {
      throw new Error(`token CSS has no ${start} block`);
    }
    return css.slice(from, css.indexOf('}', from));
  };
  const vars = new Map<string, string>();
  const blocks = theme === 'light' ? [':root {'] : [':root {', '[data-theme="dark"] {'];
  for (const start of blocks) {
    for (const m of block(start).matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
      vars.set(m[1] as string, (m[2] as string).trim());
    }
  }
  return vars;
};

/** Every rule of the component styles (base first), in source order. */
const styleRules = (styles: unknown): { selectors: string[]; body: string }[] => {
  const css = ([styles] as unknown[])
    .flat(Infinity)
    .map((r) => (r as { cssText: string }).cssText)
    .join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '');
  return [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => ({
    selectors: (m[1] as string).split(',').map((sel) => sel.trim()),
    body: m[2] as string,
  }));
};

const declarations = (body: string): [string, string][] =>
  body
    .split(';')
    .map((d) => d.trim())
    .filter((d) => d.includes(':'))
    .map((d) => {
      const i = d.indexOf(':');
      return [d.slice(0, i).trim(), d.slice(i + 1).trim()];
    });

/** Whether a `:host` / `:host(<compound>)` selector matches the host. */
const hostMatches = (host: Element, selector: string): boolean => {
  if (selector === ':host') {
    return true;
  }
  const inner = /^:host\((.*)\)$/.exec(selector)?.[1];
  return inner !== undefined && host.matches(inner);
};

/** Resolve `var(--x, fallback)` chains against host and theme properties. */
export const resolve = (value: string, props: Map<string, string>, depth = 0): string => {
  if (depth > 20) {
    throw new Error(`unresolvable value ${value}`);
  }
  const m = /^var\(\s*(--[\w-]+)\s*(?:,\s*(.*))?\)$/.exec(value);
  if (!m) {
    return value;
  }
  const next = props.get(m[1] as string) ?? m[2];
  if (next === undefined) {
    throw new Error(`${m[1]} is not defined`);
  }
  return resolve(next.trim(), props, depth + 1);
};

/** Resolve a token custom property in the given theme. */
export const tokenColor = (name: string, theme: Theme): string =>
  resolve(`var(${name})`, themeVars(theme));

/** The colour the browser would paint inside the host's `.sketch-fill` path. */
export const computedSketchFill = (host: Element, styles: unknown, theme: Theme): string => {
  const props = themeVars(theme);
  let fill = 'none';
  for (const rule of styleRules(styles)) {
    for (const [prop, value] of declarations(rule.body)) {
      if (prop.startsWith('--') && rule.selectors.some((sel) => hostMatches(host, sel))) {
        props.set(prop, value);
      }
      if (prop === 'fill' && rule.selectors.includes('.sketch-fill')) {
        fill = value;
      }
    }
  }
  return resolve(fill, props);
};

const luminance = (hex: string): number => {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) {
    throw new Error(`expected an opaque hex colour, got ${hex}`);
  }
  const channels = [0, 2, 4].map((i) => Number.parseInt((m[1] as string).slice(i, i + 2), 16));
  const [r, g, b] = channels.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** WCAG 2.1 contrast ratio between two opaque hex colours. */
export const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};
