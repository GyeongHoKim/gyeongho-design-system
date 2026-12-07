import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';

// GHD-68: the code examples on component pages are meant to be copied, so
// they must work as written, in both the en and ko pages: a TS/TSX block must
// parse (e.g. no adjacent JSX elements without a fragment, TS2657), and a
// Web Components example must import every custom element it renders.

const websiteDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const pagesDir = join(websiteDir, 'src', 'pages');
const tscBin = join(websiteDir, 'node_modules', 'typescript', 'bin', 'tsc');

interface Example {
  id: string;
  file: string;
}

const workDir = mkdtempSync(join(tmpdir(), 'ghds-code-examples-'));
afterAll(() => rmSync(workDir, { recursive: true, force: true }));

const examples: Example[] = [];
const htmlExamples: { id: string; body: string }[] = [];
for (const locale of ['en', 'ko']) {
  const dir = join(pagesDir, locale, 'components');
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.mdx'))) {
    const source = readFileSync(join(dir, name), 'utf8');
    const heading = locale === 'en' ? '## Code examples' : '## 코드 예시';
    const start = source.indexOf(`\n${heading}\n`);
    if (start !== -1) {
      const rest = source.slice(start + heading.length + 2);
      const end = rest.search(/^## /m);
      const section = end === -1 ? rest : rest.slice(0, end);
      for (const match of section.matchAll(/^```html\n([\s\S]*?)^```/gm)) {
        htmlExamples.push({ id: `${locale}/components/${name}`, body: match[1] ?? '' });
      }
    }
    let index = 0;
    for (const match of source.matchAll(/^```(tsx|ts)\n([\s\S]*?)^```/gm)) {
      index += 1;
      const file = `${locale}-${name.replace(/\.mdx$/, '')}-${index}.${match[1]}`;
      writeFileSync(join(workDir, file), match[2] ?? '');
      examples.push({ id: `${locale}/components/${name} block ${index}`, file });
    }
  }
}

/**
 * Syntax-level diagnostics only: TS1xxx parse errors, TS17xxx JSX errors and
 * TS2657 (adjacent JSX). Semantic errors are expected — snippets use free
 * identifiers and their imports are not resolved here.
 */
function syntaxErrors(): string[] {
  const result = spawnSync(
    process.execPath,
    [
      tscBin,
      '--noEmit',
      '--jsx',
      'preserve',
      '--noResolve',
      '--types',
      '',
      '--pretty',
      'false',
      ...examples.map((e) => e.file),
    ],
    { cwd: workDir, encoding: 'utf8' },
  );
  return result.stdout
    .split('\n')
    .filter((line) => /error TS(1\d{3}|17\d{3}|2657):/.test(line))
    .map((line) => {
      const file = line.slice(0, line.indexOf('('));
      const example = examples.find((e) => e.file === file);
      return `${example?.id ?? file}: ${line.slice(line.indexOf('error'))}`;
    });
}

describe('component page code examples', () => {
  it('finds TS/TSX examples', () => {
    expect(examples.length).toBeGreaterThan(0);
  });

  // One `tsc` run over every example takes about 3 s, and longer when CI runs
  // the other packages' tests at the same time, so the 5 s default is too
  // short (GHD-123).
  it('parse as valid TS/TSX', { timeout: 30_000 }, () => {
    expect(syntaxErrors()).toEqual([]);
  });

  it('import every Web Component they render', () => {
    expect(htmlExamples.length).toBeGreaterThan(0);
    const missing: string[] = [];
    for (const { id, body } of htmlExamples) {
      const imported = new Set(
        [...body.matchAll(/@ghds\/web-components\/([a-z-]+)/g)].map((m) => m[1]),
      );
      for (const tag of new Set([...body.matchAll(/<gh-([a-z-]+)/g)].map((m) => m[1]))) {
        if (!imported.has(tag)) missing.push(`${id}: <gh-${tag}>`);
      }
    }
    expect(missing).toEqual([]);
  });
});
