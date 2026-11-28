import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  type HastElement as Element,
  type HastParent as Root,
  rehypeTableScroll,
} from '../src/lib/rehypeTableScroll';

// GHD-69: wide tables made whole doc pages scroll sideways at a 375px
// viewport. Every table must sit inside its own horizontal scroll container
// (`.table-scroll`) so only the table scrolls, never the page.

function table(): Element {
  return { type: 'element', tagName: 'table', properties: {}, children: [] };
}

function heading(tagName: string, text: string): Element {
  return { type: 'element', tagName, properties: {}, children: [{ type: 'text', value: text }] };
}

function headerTable(...cells: string[]): Element {
  return {
    type: 'element',
    tagName: 'table',
    properties: {},
    children: [
      {
        type: 'element',
        tagName: 'thead',
        properties: {},
        children: [
          {
            type: 'element',
            tagName: 'tr',
            properties: {},
            children: cells.map((cell) => heading('th', cell)),
          },
        ],
      },
    ],
  };
}

function run(tree: Root): Root {
  rehypeTableScroll()(tree);
  return tree;
}

describe('rehypeTableScroll', () => {
  it('wraps a markdown table in a focusable scroll container', () => {
    const tree = run({ children: [table()] });
    const [wrapper] = tree.children as Element[];
    expect(wrapper?.tagName).toBe('div');
    expect(wrapper?.properties.className).toEqual(['table-scroll']);
    expect(wrapper?.properties.tabIndex).toBe(0);
    expect((wrapper?.children[0] as Element).tagName).toBe('table');
  });

  // The wrapper is a tab stop, so it must be a named region (WAI scrollable
  // region pattern); otherwise a screen reader announces nothing on focus.
  it('makes the wrapper a region named after the nearest preceding heading', () => {
    const tree = run({
      children: [
        heading('h2', 'Props'),
        {
          type: 'element',
          tagName: 'section',
          properties: {},
          children: [heading('h3', 'Keyboard'), table()],
        },
        table(),
      ],
    });
    const section = tree.children[1] as Element;
    const nested = section.children[1] as Element;
    expect(nested.properties.role).toBe('region');
    expect(nested.properties.ariaLabel).toBe('Keyboard');
    const later = tree.children[2] as Element;
    expect(later.properties.role).toBe('region');
    expect(later.properties.ariaLabel).toBe('Keyboard');
  });

  it('names the region after the header cells when no heading precedes it', () => {
    const tree = run({ children: [headerTable('Key', 'Action')] });
    const wrapper = tree.children[0] as Element;
    expect(wrapper.properties.role).toBe('region');
    expect(wrapper.properties.ariaLabel).toBe('Key, Action');
  });

  it('wraps tables nested inside other elements', () => {
    const tree = run({
      children: [
        { type: 'element', tagName: 'section', properties: {}, children: [table(), table()] },
      ],
    });
    const section = tree.children[0] as Element;
    expect(section.children).toHaveLength(2);
    for (const child of section.children as Element[]) {
      expect(child.properties.className).toEqual(['table-scroll']);
      expect((child.children[0] as Element).tagName).toBe('table');
    }
  });

  it('does not double-wrap when run twice', () => {
    const tree = run(run({ children: [table()] }));
    const wrapper = tree.children[0] as Element;
    expect((wrapper.children[0] as Element).tagName).toBe('table');
  });
});

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');

function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(path);
    return entry.name.endsWith('.html') ? [path] : [];
  });
}

describe('built site', () => {
  it('has been built (turbo runs `build` before `test`)', () => {
    expect(existsSync(dist), 'apps/website/dist is missing; run `pnpm build` first').toBe(true);
  });

  it('wraps every rendered table in a .table-scroll container', () => {
    const unwrapped: string[] = [];
    for (const file of htmlFiles(dist)) {
      const html = readFileSync(file, 'utf8');
      // Each <table> must be the first element inside a .table-scroll wrapper.
      const tables = html.match(/<table\b/g)?.length ?? 0;
      const wrapped = html.match(/<div class="table-scroll"[^>]*>\s*<table\b/g)?.length ?? 0;
      if (wrapped !== tables)
        unwrapped.push(`${relative(dist, file)} (${tables - wrapped} unwrapped)`);
    }
    expect(unwrapped).toEqual([]);
  });

  it('gives every focusable .table-scroll wrapper role="region" and a non-empty aria-label', () => {
    const unnamed: string[] = [];
    for (const file of htmlFiles(dist)) {
      const html = readFileSync(file, 'utf8');
      for (const [tag] of html.matchAll(/<div class="table-scroll"[^>]*>/g)) {
        if (!/\brole="region"/.test(tag) || !/\baria-label="[^"]+"/.test(tag))
          unnamed.push(`${relative(dist, file)}: ${tag}`);
      }
    }
    expect(unnamed).toEqual([]);
  });

  // A screen-reader user picking a landmark from a list cannot tell apart
  // regions with the same name (e.g. three "React @ghds/react props" tables
  // on the Card page), so names must be unique within a page.
  it('gives the .table-scroll regions on a page distinct names', () => {
    const duplicates: string[] = [];
    for (const file of htmlFiles(dist)) {
      const html = readFileSync(file, 'utf8');
      const seen = new Set<string>();
      for (const [, label] of html.matchAll(
        /<div class="table-scroll"[^>]*\baria-label="([^"]*)"/g,
      )) {
        if (label === undefined) continue;
        if (seen.has(label)) duplicates.push(`${relative(dist, file)}: ${label}`);
        seen.add(label);
      }
    }
    expect(duplicates).toEqual([]);
  });
});

describe('global.css narrow-viewport rules', () => {
  const css = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), '..', 'src/styles/global.css'),
    'utf8',
  );
  const rule = (selector: string): string => {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return css.match(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
  };

  it('styles .table-scroll as a horizontal scroll container', () => {
    expect(rule('.table-scroll')).toMatch(/overflow-x:\s*auto/);
    expect(rule('.table-scroll')).toMatch(/max-width:\s*100%/);
  });

  it('lets the theme playground snippet scroll inside its own box', () => {
    expect(rule('.playground-snippet')).toMatch(/overflow-x:\s*auto/);
  });

  // The snippet box is a scroll container, so (like .table-scroll) it must be
  // a tab stop for keyboard users in browsers that do not focus scrollers on
  // their own (Safari), and a named region so focus is announced. A <section>
  // with an accessible name is a region landmark.
  it('makes the theme playground snippet a focusable, named region', () => {
    const source = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), '..', 'src/components/ThemePlayground.tsx'),
      'utf8',
    );
    const box = source.match(/<section className="playground-snippet"[^>]*>/)?.[0] ?? '';
    expect(box).toMatch(/tabIndex=\{0\}/);
    expect(box).toMatch(/aria-label(ledby)?=/);
  });

  it('lets long inline code in prose wrap instead of widening the page', () => {
    expect(css).toMatch(/\.prose p code,\s*\.prose li code\s*\{[^}]*overflow-wrap:\s*anywhere/);
  });
});
