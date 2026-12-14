/**
 * GHD-135: what opens the list of `<gh-combobox>`. Real clicks, Tab and labels need a
 * real browser: jsdom moves no focus on a click inside a shadow root.
 */
/// <reference types="@vitest/browser/providers/playwright" />
import '@ghds/tokens/css';
import '@ghds/web-components/combobox';
import '@ghds/web-components/form-field';
import type { GhCombobox } from '@ghds/web-components/combobox';
import { page, userEvent } from '@vitest/browser/context';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('opening a gh-combobox (GHD-135)', () => {
  let host: GhCombobox;

  const input = () => host.shadowRoot?.querySelector('input') as HTMLInputElement;
  const expectExpanded = (expanded: boolean) =>
    expect.poll(() => input().getAttribute('aria-expanded')).toBe(String(expanded));

  beforeEach(async () => {
    await page.viewport(414, 600);
    document.body.innerHTML = `<button id="before">Before</button>
      <label for="fruit" id="outside">Fruit</label>
      <gh-combobox id="fruit" label="Favourite fruit"></gh-combobox>
      <button id="after">After</button>`;
    host = document.querySelector('gh-combobox') as GhCombobox;
    host.options = [
      { value: 'apple', label: 'Apple' },
      { value: 'banana', label: 'Banana' },
    ];
    await host.updateComplete;
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  it('opens again on a click after an option was chosen', async () => {
    await userEvent.click(input());
    await expectExpanded(true);
    await userEvent.click(host.shadowRoot?.querySelector('[role="option"]') as HTMLElement);
    expect(host.value).toBe('apple');
    await expectExpanded(false);
    expect(host.shadowRoot?.activeElement).toBe(input());
    await userEvent.click(input());
    await expectExpanded(true);
  });

  it('opens on a click after Escape', async () => {
    await userEvent.click(input());
    await expectExpanded(true);
    await userEvent.keyboard('{Escape}');
    await expectExpanded(false);
    await userEvent.click(input());
    await expectExpanded(true);
  });

  it('stays closed when Tab passes through it', async () => {
    document.querySelector<HTMLElement>('#before')?.focus();
    await userEvent.tab();
    expect(host.shadowRoot?.activeElement).toBe(input());
    await host.updateComplete;
    expect(input().getAttribute('aria-expanded')).toBe('false');
    await userEvent.keyboard('{ArrowDown}');
    await expectExpanded(true);
    await userEvent.tab();
    expect(document.activeElement?.id).toBe('after');
    await expectExpanded(false);
  });

  it('opens from its own label and from a `<label for>` outside', async () => {
    await userEvent.click(host.shadowRoot?.querySelector('label') as HTMLElement);
    await expectExpanded(true);
    await userEvent.keyboard('{Escape}');
    await expectExpanded(false);
    await userEvent.click(document.querySelector('#outside') as HTMLElement);
    await expectExpanded(true);
    expect(host.shadowRoot?.activeElement).toBe(input());
  });

  it('opens from the label of a gh-form-field around it', async () => {
    document.body.innerHTML = `<gh-form-field label="Fruit"><gh-combobox></gh-combobox></gh-form-field>`;
    host = document.querySelector('gh-combobox') as GhCombobox;
    await host.updateComplete;
    const label = document.querySelector('gh-form-field')?.shadowRoot?.querySelector('label');
    await userEvent.click(label as HTMLElement);
    await expectExpanded(true);
    expect(host.shadowRoot?.activeElement).toBe(input());
  });
});
