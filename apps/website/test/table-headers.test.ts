import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// GHD-90: the props, state and keyboard tables (and the Do/Don't lists) on
// Korean pages showed English headers and labels. They now follow the page
// locale; English pages keep their English text.

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');

function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(path);
    return entry.name.endsWith('.html') ? [path] : [];
  });
}

function page(locale: string, slug: string): string {
  const path = join(dist, locale, 'components', slug, 'index.html');
  expect(existsSync(path), `${relative(dist, path)} is missing; run \`pnpm build\` first`).toBe(
    true,
  );
  return readFileSync(path, 'utf8');
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  apos: "'",
  gt: '>',
  lt: '<',
  quot: '"',
};

// Astro escapes text in the built HTML (`Don't` becomes `Don&#39;t`), so
// decode entities before comparing a rendered label with its source text.
const decode = (text: string): string =>
  text.replace(/&(?:#(\d+)|#x([\da-f]+)|([a-z]+));/gi, (entity, dec, hex, name) => {
    if (dec) return String.fromCodePoint(Number(dec));
    if (hex) return String.fromCodePoint(Number.parseInt(hex, 16));
    return NAMED_ENTITIES[name.toLowerCase()] ?? entity;
  });

const columnHeaders = (html: string): string[] =>
  [...html.matchAll(/<th scope="col"[^>]*>([^<]*)<\/th>/g)].map(([, text]) => decode(text ?? ''));

const demoLabels = (html: string): string[] =>
  [...html.matchAll(/<p class="demo-label"[^>]*>([^<]*)<\/p>/g)].map(([, text]) =>
    decode(text ?? ''),
  );

const ENGLISH_TABLE_TEXT = [
  'Prop',
  'Type',
  'Default',
  'Description',
  'Key',
  'Action',
  'State',
  'Status',
  'Notes',
];

describe('component table headers follow the page locale', () => {
  it('shows no English table headers or labels on any Korean page', () => {
    const english: string[] = [];
    for (const file of htmlFiles(join(dist, 'ko'))) {
      const html = readFileSync(file, 'utf8');
      for (const header of columnHeaders(html)) {
        if (ENGLISH_TABLE_TEXT.includes(header)) english.push(`${relative(dist, file)}: ${header}`);
      }
      for (const [text] of html.matchAll(/<td>(Implemented|Not implemented)<\/td>/g)) {
        english.push(`${relative(dist, file)}: ${text}`);
      }
      for (const label of demoLabels(html)) {
        if (label === 'Do' || label === "Don't") english.push(`${relative(dist, file)}: ${label}`);
      }
    }
    expect(english).toEqual([]);
  });

  it('shows Korean headers in the Korean props, state and keyboard tables', () => {
    const button = columnHeaders(page('ko', 'button'));
    expect(button).toEqual(expect.arrayContaining(['속성', '타입', '기본값', '설명']));
    expect(button).toEqual(expect.arrayContaining(['상태', '지원 여부', '메모']));
    expect(columnHeaders(page('ko', 'accordion'))).toEqual(expect.arrayContaining(['키', '동작']));
  });

  it('keeps the English headers on English pages', () => {
    const button = columnHeaders(page('en', 'button'));
    expect(button).toEqual(expect.arrayContaining(['Prop', 'Type', 'Default', 'Description']));
    expect(button).toEqual(expect.arrayContaining(['State', 'Status', 'Notes']));
    expect(columnHeaders(page('en', 'accordion'))).toEqual(
      expect.arrayContaining(['Key', 'Action']),
    );
  });

  it("reads the English Do and Don't labels on English pages", () => {
    expect(demoLabels(page('en', 'button'))).toEqual(expect.arrayContaining(['Do', "Don't"]));
  });
});
