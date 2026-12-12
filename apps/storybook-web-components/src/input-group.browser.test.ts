/**
 * GHD-111: `disabled` on `<gh-input-group>` alone must disable the slotted
 * input. Real focus, typing and slotted styles need Chromium, not jsdom.
 */
/// <reference types="@vitest/browser/providers/playwright" />
import '@ghds/tokens/css';
import '@ghds/web-components/input-group';
import { userEvent } from '@vitest/browser/context';
import { afterEach, describe, expect, it } from 'vitest';

type Group = HTMLElement & { disabled: boolean; updateComplete: Promise<boolean> };

async function render(markup: string): Promise<{ group: Group; input: HTMLInputElement }> {
  document.body.innerHTML = markup;
  const group = document.querySelector('gh-input-group') as Group;
  await group.updateComplete;
  return { group, input: group.querySelector('input') as HTMLInputElement };
}

/** The computed colour a CSS variable resolves to, through a probe element. */
function tokenColor(variable: string): string {
  const probe = document.createElement('span');
  probe.style.color = `var(${variable})`;
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

describe('a disabled gh-input-group in Chromium (GHD-111)', () => {
  afterEach(() => {
    document.body.replaceChildren();
    document.documentElement.removeAttribute('data-theme');
  });

  it('takes the input out of focus order and ignores typing', async () => {
    const { input } = await render(
      '<gh-input-group disabled><input aria-label="Site" value="a"></gh-input-group><button>After</button>',
    );
    input.focus();
    expect(document.activeElement).not.toBe(input);
    await userEvent.tab();
    expect(document.activeElement).toBe(document.querySelector('button'));
    await userEvent.keyboard('b');
    expect(input.value).toBe('a');
    expect(input.matches(':disabled')).toBe(true);
  });

  it.each(['light', 'dark'])(
    'paints the value with the disabled token in the %s theme, and back once enabled',
    async (theme) => {
      document.documentElement.setAttribute('data-theme', theme);
      const { group, input } = await render(
        '<gh-input-group disabled><input aria-label="Site" value="a"></gh-input-group>',
      );
      const disabledColor = tokenColor('--comp-inputGroup-text-disabled');
      const valueColor = tokenColor('--comp-inputGroup-text-value');
      expect(disabledColor).not.toBe(valueColor);
      expect(getComputedStyle(input).color).toBe(disabledColor);
      expect(getComputedStyle(input).cursor).toBe('not-allowed');

      group.disabled = false;
      await group.updateComplete;
      expect(getComputedStyle(input).color).toBe(valueColor);
      input.focus();
      expect(document.activeElement).toBe(input);
      await userEvent.keyboard('{End}b');
      expect(input.value).toBe('ab');
    },
  );
});
