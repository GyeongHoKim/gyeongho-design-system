/**
 * A disabled gh-checkbox-group or gh-radio-group disables its slotted controls
 * through their own `disabled`, which jsdom cannot check against real clicks
 * and the browser's form-associated disabled state.
 */
/// <reference types="@vitest/browser/providers/playwright" />
import '@ghds/tokens/css';
import '@ghds/web-components/checkbox';
import '@ghds/web-components/checkbox-group';
import '@ghds/web-components/radio';
import '@ghds/web-components/radio-group';
import { userEvent } from '@vitest/browser/context';
import { afterEach, describe, expect, it } from 'vitest';

type Disableable = HTMLElement & { disabled: boolean; updateComplete: Promise<boolean> };
type Control = Disableable & { checked: boolean };

/** The native input that takes a click on the control's box. */
function inputOf(control: Control): HTMLInputElement {
  const input = control.shadowRoot?.querySelector('input');
  if (!input) {
    throw new Error('input not rendered');
  }
  return input;
}

describe.each([
  { group: 'gh-checkbox-group', control: 'gh-checkbox' },
  { group: 'gh-radio-group', control: 'gh-radio' },
])('a disabled $group in Chromium', ({ group, control }) => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  async function render(): Promise<{ el: Disableable; target: Control }> {
    document.body.innerHTML = `<${group} label="Options" disabled>
      <${control} label="One" name="n" value="1"></${control}>
    </${group}>`;
    const el = document.querySelector(group) as Disableable;
    const target = document.querySelector(control) as Control;
    await el.updateComplete;
    await target.updateComplete;
    return { el, target };
  }

  it(`makes the slotted ${control} :disabled and ignores clicks`, async () => {
    const { target } = await render();
    expect(target.matches(':disabled')).toBe(true);
    await userEvent.click(inputOf(target), { force: true });
    expect(target.checked).toBe(false);
  });

  it(`lets the slotted ${control} be clicked once the group is enabled`, async () => {
    const { el, target } = await render();
    el.disabled = false;
    await el.updateComplete;
    await target.updateComplete;
    expect(target.matches(':disabled')).toBe(false);
    await userEvent.click(inputOf(target));
    expect(target.checked).toBe(true);
  });
});
