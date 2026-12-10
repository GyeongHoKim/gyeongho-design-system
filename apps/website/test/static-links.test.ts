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

/**
 * A `title-link` gh-card whose `slot="title"` heading holds a light-DOM `<a href>` ending in
 * `path` (GHD-83): the link is named by the title alone.
 */
const titleLinkInside = (path: string): RegExp =>
  new RegExp(
    `<gh-card\\b[^>]*\\stitle-link\\b[^>]*>\\s*<h3\\b[^>]*\\sslot="title"[^>]*>\\s*<a\\b[^>]*\\shref="[^"]*${escapeRegExp(path)}"`,
  );

/** A custom element whose first child is a light-DOM `<a href>` ending in `path`. */
const anchorInside = (tag: string, path: string): RegExp =>
  new RegExp(`<${tag}\\b[^>]*>\\s*<a\\b[^>]*\\shref="[^"]*${escapeRegExp(path)}"`);

describe.each(['en', 'ko'] as const)('built /%s/ home page static links', (locale) => {
  it('renders the hero CTAs as light-DOM anchors inside gh-button', () => {
    const html = page(locale);
    expect(html).toMatch(anchorInside('gh-button', `/${locale}/getting-started/`));
    expect(html).toMatch(anchorInside('gh-button', `/${locale}/components/`));
  });

  it('renders every explore card link as a light-DOM anchor in the gh-card title', () => {
    const html = page(locale);
    for (const item of NAV) {
      expect(html).toMatch(titleLinkInside(`/${locale}${item.href}`));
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

describe('home page card links', () => {
  const globalCss = readFileSync(
    fileURLToPath(new URL('../src/styles/global.css', import.meta.url)),
    'utf8',
  );
  const cardLinkRule = (): string => {
    const match = /(?:^|\n)\.card-link\s*{([^}]*)}/.exec(globalCss);
    if (!match?.[1]) throw new Error('no .card-link rule in global.css');
    return match[1];
  };

  // gh-card hovers (lifts) on its host, while the light-DOM anchor only covers
  // the paper: a host stretched to the grid row would leave a strip below a
  // shorter card that lifts on hover but does not follow the link.
  // The site's own `h3` rule is document CSS, which wins over gh-card's
  // `::slotted()` title style, so the card titles need a rule of their own.
  it('gives the card titles the title typography over the global h3 rule', () => {
    const match = /(?:^|\n)\.card-link h3\s*{([^}]*)}/.exec(globalCss);
    expect(match?.[1]).toMatch(/font-size:\s*var\(--sys-typography-title-fontSize\)/);
    expect(match?.[1]).toMatch(/font-family:\s*var\(--sys-typography-title-fontFamily\)/);
  });

  it('keeps each gh-card host as tall as its paper and anchor, not stretched to the row', () => {
    const rule = cardLinkRule();
    expect(rule).not.toMatch(/height:\s*100%/);
    expect(rule).toMatch(/align-self:\s*start/);
  });
});
