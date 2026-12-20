import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
// Generated build output: type-checks only after `pnpm build`.
import { lightTokens, tokens } from '../dist/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(path.join(ROOT, 'dist/css/variables.css'), 'utf8');

/** The `--name: value;` declarations of the first block that opens with `opener`. */
function declarations(opener: string): Map<string, string> {
  const start = css.indexOf(opener);
  if (start === -1) throw new Error(`no block opens with ${opener}`);
  const body = css.slice(start + opener.length, css.indexOf('\n}', start));
  const map = new Map<string, string>();
  for (const match of body.matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
    map.set(match[1] as string, match[2] as string);
  }
  return map;
}

describe('dist/css/variables.css', () => {
  const light = declarations(':root {');
  const dark = declarations('[data-theme="dark"] {');
  const osDark = declarations('@media (prefers-color-scheme: dark) {\n  :root:not([data-theme]) {');

  it('gives the dark theme a value for every light custom property', () => {
    expect([...dark.keys()].sort()).toEqual([...light.keys()].sort());
  });

  it('changes colour values under [data-theme="dark"]', () => {
    const changed = [...dark].filter(
      ([name, value]) => name.startsWith('--sys-color-') && light.get(name) !== value,
    );
    expect(changed.length).toBeGreaterThan(0);
  });

  // Scoped to `:root:not([data-theme])` so an explicit data-theme="light" wins
  // over a dark OS setting.
  it('applies the dark values for a dark OS preference only when no data-theme is set', () => {
    expect(osDark).toEqual(dark);
  });
});

describe('dist/index.js', () => {
  it('exports the light theme as `tokens`', () => {
    expect(tokens).toBe(lightTokens);
  });
});
