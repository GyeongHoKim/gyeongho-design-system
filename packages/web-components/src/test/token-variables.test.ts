import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { GhDatePicker } from '../components/date-picker.js';
import { GhHoverCard } from '../components/hover-card.js';
import { GhNavigationMenu } from '../components/navigation-menu.js';
import { GhPopover } from '../components/popover.js';
import { themeVars } from './computed-fill.js';
import { cssTextOf, declares } from './css-rules.js';

const SRC = dirname(dirname(fileURLToPath(import.meta.url)));

function sourceFiles(): string[] {
  return readdirSync(SRC, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.ts') && !file.startsWith('test'))
    .map((file) => join(SRC, file));
}

describe('token variables', () => {
  // A var() of a token that does not exist falls back silently, so a typo or a
  // removed token only shows up as a wrong colour or stacking order.
  it('reads only sys and comp variables that @ghds/tokens/css defines', () => {
    const defined = themeVars('light');
    const missing = new Set<string>();
    for (const file of sourceFiles()) {
      for (const match of readFileSync(file, 'utf8').matchAll(/var\((--(?:sys|comp)-[\w-]+)/g)) {
        const name = match[1] as string;
        if (!defined.has(name)) {
          missing.add(name);
        }
      }
    }
    expect([...missing]).toEqual([]);
  });
});

describe('popup layers', () => {
  it.each([
    {
      name: 'gh-popover',
      styles: GhPopover.styles,
      panel: '.panel',
      token: '--comp-popover-zIndex',
    },
    {
      name: 'gh-hover-card',
      styles: GhHoverCard.styles,
      panel: '.panel',
      token: '--comp-hoverCard-zIndex',
    },
    {
      name: 'gh-navigation-menu',
      styles: GhNavigationMenu.styles,
      panel: '.panel',
      token: '--comp-navigationMenu-panel-zIndex',
    },
    {
      name: 'gh-date-picker',
      styles: GhDatePicker.styles,
      panel: '.popover',
      token: '--comp-popover-zIndex',
    },
  ])('$name stacks its panel on $token', ({ styles, panel, token }) => {
    expect(declares(cssTextOf(styles), panel, 'z-index', token)).toBe(true);
  });
});
