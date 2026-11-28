import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// GHD-68: English component pages have a "Code examples" section between
// Props API and the live demo; their Korean pages did not, so Korean readers
// had to switch languages to see usage code. Every ko page must carry the same
// examples (only the code comments are translated), in the same position.

const pagesDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'pages');
const enDir = join(pagesDir, 'en', 'components');
const koDir = join(pagesDir, 'ko', 'components');

interface CodeBlock {
  lang: string;
  body: string;
}

function headings(source: string): string[] {
  return source.split('\n').filter((line) => line.startsWith('## '));
}

/** Returns the lines of the `## heading` section, up to the next `## ` heading. */
function section(source: string, heading: string): string {
  const lines = source.split('\n');
  const start = lines.indexOf(heading);
  if (start === -1) return '';
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith('## '));
  return (end === -1 ? rest : rest.slice(0, end)).join('\n');
}

function codeBlocks(markdown: string): CodeBlock[] {
  const blocks: CodeBlock[] = [];
  let current: { lang: string; lines: string[] } | null = null;
  for (const line of markdown.split('\n')) {
    if (line.startsWith('```')) {
      if (current) {
        blocks.push({ lang: current.lang, body: current.lines.join('\n') });
        current = null;
      } else {
        current = { lang: line.slice(3).trim(), lines: [] };
      }
    } else if (current) {
      current.lines.push(line);
    }
  }
  return blocks;
}

/**
 * Drops comments so an en block and its translated ko block compare equal:
 * `{/* … *\/}`, `<!-- … -->` and `//` comments that start a line or follow
 * whitespace (so `https://` survives). Lines left empty are removed.
 */
function stripComments(code: string): string {
  return code
    .split('\n')
    .map((line) => {
      let out = line;
      for (;;) {
        const open = out.indexOf('{/*');
        const close = open === -1 ? -1 : out.indexOf('*/}', open);
        if (close === -1) break;
        out = out.slice(0, open) + out.slice(close + 3);
      }
      for (;;) {
        const open = out.indexOf('<!--');
        const close = open === -1 ? -1 : out.indexOf('-->', open);
        if (close === -1) break;
        out = out.slice(0, open) + out.slice(close + 3);
      }
      const slash = out.search(/(^|\s)\/\//);
      if (slash !== -1) out = out.slice(0, slash);
      return out.trimEnd();
    })
    .filter((line) => line.trim() !== '')
    .join('\n');
}

/**
 * The language-independent shape of an example: its import lines, element
 * names and prop/attribute names, in order. Display strings may be
 * translated, but the ko example must use the same API as the en one.
 */
function skeleton(code: string): string[] {
  const shape: string[] = [];
  for (const line of stripComments(code).split('\n')) {
    if (/^\s*import\s/.test(line)) {
      shape.push(line.trim());
      continue;
    }
    for (const match of line.matchAll(/<\/?([A-Za-z][\w.-]*)|([A-Za-z_$][\w$-]*)=(?!=)/g)) {
      shape.push(match[1] ? `<${match[1]}` : `${match[2]}=`);
    }
  }
  return shape;
}

/** The comment text of a block, collected from the same comment forms. */
function commentText(code: string): string {
  const found: string[] = [];
  // Scan the whole block (not line by line) so multi-line comments count too.
  for (const [open, close] of [
    ['{/*', '*/}'],
    ['<!--', '-->'],
  ] as const) {
    let from = 0;
    for (;;) {
      const start = code.indexOf(open, from);
      if (start === -1) break;
      const end = code.indexOf(close, start + open.length);
      if (end === -1) break;
      found.push(code.slice(start + open.length, end));
      from = end + close.length;
    }
  }
  for (const line of code.split('\n')) {
    const slash = line.search(/(^|\s)\/\//);
    if (slash !== -1) found.push(line.slice(slash));
  }
  return found.join('\n');
}

const enPages = readdirSync(enDir)
  .filter((name) => name.endsWith('.mdx'))
  .filter((name) => readFileSync(join(enDir, name), 'utf8').includes('\n## Code examples\n'));

describe('ko component pages mirror the en code examples', () => {
  it('finds en pages with a code-example section', () => {
    expect(enPages.length).toBeGreaterThan(0);
  });

  it.each(enPages)('%s', (name) => {
    const en = readFileSync(join(enDir, name), 'utf8');
    const ko = readFileSync(join(koDir, name), 'utf8');

    const koHeadings = headings(ko);
    expect(koHeadings.filter((h) => h === '## 코드 예시')).toHaveLength(1);
    const idx = koHeadings.indexOf('## 코드 예시');
    expect(koHeadings[idx - 1]).toBe('## Props API');
    expect(koHeadings[idx + 1]).toBe('## 라이브 데모');

    const enBlocks = codeBlocks(section(en, '## Code examples'));
    const koBlocks = codeBlocks(section(ko, '## 코드 예시'));
    expect(koBlocks.map((b) => b.lang)).toEqual(enBlocks.map((b) => b.lang));
    expect(koBlocks.map((b) => skeleton(b.body))).toEqual(enBlocks.map((b) => skeleton(b.body)));

    // Comments are translated: a ko block whose en counterpart has prose in
    // its comments must have Korean comments too.
    for (const [i, block] of koBlocks.entries()) {
      const enProse = commentText(enBlocks[i]?.body ?? '').replace(
        /@ghds\/[\w-]+|React Native|Web Components/g,
        '',
      );
      if (/[a-z]{2,} [a-z]{2,}/i.test(enProse)) {
        expect(commentText(block.body)).toMatch(/[\uac00-\ud7a3]/);
      }
    }

    // Stray snippets after the live demo must be folded into the section.
    expect(codeBlocks(section(ko, '## 라이브 데모'))).toEqual([]);
  });
});
