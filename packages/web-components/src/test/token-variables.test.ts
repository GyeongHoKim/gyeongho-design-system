import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { GhCombobox } from '../components/combobox.js';
import { GhDatePicker } from '../components/date-picker.js';
import { GhHoverCard } from '../components/hover-card.js';
import { GhInput } from '../components/input.js';
import { GhNavigationMenu } from '../components/navigation-menu.js';
import { GhPopover } from '../components/popover.js';
import { GhSelect } from '../components/select.js';
import { GhTextarea } from '../components/textarea.js';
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

describe('field labels', () => {
  // The React fields paint their labels with these tokens. Combobox has no label
  // token of its own and renders the shared Label there.
  it.each([
    { name: 'gh-input', styles: GhInput.styles, token: '--comp-input-text-label' },
    { name: 'gh-textarea', styles: GhTextarea.styles, token: '--comp-textarea-text-label' },
    { name: 'gh-select', styles: GhSelect.styles, token: '--comp-select-trigger-text-label' },
    { name: 'gh-combobox', styles: GhCombobox.styles, token: '--comp-label-text-default' },
  ])('$name colours its label with $token', ({ styles, token }) => {
    expect(declares(cssTextOf(styles), 'label', 'color', token)).toBe(true);
  });
});
