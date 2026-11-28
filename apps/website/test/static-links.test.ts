import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { NAV } from '../src/lib/nav';

/**
 * GHD-71: links rendered by gh-button / gh-card must be real `<a href>`
 * elements in the built static HTML, before any JavaScript upgrades the
 * custom elements. The site is built before tests run (turbo `test` depends
 * on `build`).
 */
const page = (locale: 'en' | 'ko'): string => {
  const path = fileURLToPath(new URL(`../dist/${locale}/index.html`, import.meta.url));
  if (!existsSync(path)) {
    throw new Error(`${path} is missing: run \`pnpm build\` before the website tests`);
  }
  return readFileSync(path, 'utf8');
};

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

/** A custom element whose first child is a light-DOM `<a href>` ending in `path`. */
const anchorInside = (tag: string, path: string): RegExp =>
  new RegExp(`<${tag}\\b[^>]*>\\s*<a\\b[^>]*\\shref="[^"]*${escapeRegExp(path)}"`);

describe.each(['en', 'ko'] as const)('built /%s/ home page static links', (locale) => {
  it('renders the hero CTAs as light-DOM anchors inside gh-button', () => {
    const html = page(locale);
    expect(html).toMatch(anchorInside('gh-button', `/${locale}/getting-started/`));
    expect(html).toMatch(anchorInside('gh-button', `/${locale}/components/`));
  });

  it('renders every explore card as a light-DOM anchor inside gh-card', () => {
    const html = page(locale);
    for (const item of NAV) {
      expect(html).toMatch(anchorInside('gh-card', `/${locale}${item.href}`));
    }
  });

  it('renders the language switcher as a light-DOM anchor inside gh-button', () => {
    const other = locale === 'en' ? 'ko' : 'en';
    expect(page(locale)).toMatch(anchorInside('gh-button', `/${other}/`));
  });

  it('never relies on the shadow-rendered href attribute on gh-button / gh-card', () => {
    expect(page(locale)).not.toMatch(/<gh-(button|card)\b[^>]*\shref=/);
  });
});
