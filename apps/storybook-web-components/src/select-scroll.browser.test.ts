/**
 * GHD-129: a long `<gh-select>` / `<gh-combobox>` list stays inside the window
 * and scrolls. Layout, scrolling and focus need a real browser, not jsdom.
 */
/// <reference types="@vitest/browser/providers/playwright" />
import '@ghds/tokens/css';
import '@ghds/web-components/combobox';
import '@ghds/web-components/select';
import { page, userEvent } from '@vitest/browser/context';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Field = HTMLElement & {
  options: { value: string; label: string }[];
  value: string;
  updateComplete: Promise<boolean>;
};

const OPTIONS = Array.from({ length: 60 }, (_, i) => ({
  value: `o${i + 1}`,
  label: `Option ${i + 1}`,
}));

function inShadow<T extends Element>(host: Element, selector: string): T {
  const found = host.shadowRoot?.querySelector<T>(selector);
  if (!found) {
    throw new Error(`${selector} not rendered`);
  }
  return found;
}

describe.each([
  ['gh-select', 'button'],
  ['gh-combobox', 'input'],
])('a long %s list (GHD-129)', (tag, controlSelector) => {
  let host: Field;
  let control: HTMLElement;
  let panel: HTMLElement;
  let lastOption: HTMLElement;

  beforeEach(async () => {
    await page.viewport(414, 600);
    document.body.innerHTML = `<${tag} aria-label="Options"></${tag}><button id="after">After</button>`;
    host = document.querySelector(tag) as Field;
    host.options = OPTIONS;
    await host.updateComplete;
    control = inShadow(host, controlSelector);
    await userEvent.click(control);
    panel = inShadow(host, 'gh-select-listbox');
    await vi.waitFor(() => expect(panel.style.top).not.toBe(''));
    lastOption = inShadow(host, '[role="option"]:last-of-type');
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  it('keeps the panel inside the window and scrolls to the last option', async () => {
    await vi.waitFor(() =>
      expect(inShadow(panel, '.content').getBoundingClientRect().bottom).toBeLessThanOrEqual(600),
    );
    lastOption.scrollIntoView({ block: 'nearest' });
    const bottom = lastOption.getBoundingClientRect().bottom;
    expect(bottom).toBeGreaterThan(panel.getBoundingClientRect().top);
    expect(bottom).toBeLessThanOrEqual(panel.getBoundingClientRect().bottom);
  });

  it('keeps the outline around the whole panel while the list scrolls', async () => {
    lastOption.scrollIntoView({ block: 'nearest' });
    const outline = inShadow(panel, 'svg.sketch').getBoundingClientRect();
    const box = inShadow(panel, '.content').getBoundingClientRect();
    expect(outline.top).toBeCloseTo(box.top, 0);
    expect(outline.bottom).toBeCloseTo(box.bottom, 0);
    expect(box.bottom).toBeCloseTo(panel.getBoundingClientRect().bottom, 0);
  });

  it('is not a Tab stop', async () => {
    await userEvent.tab();
    expect(document.activeElement).toBe(document.querySelector('#after'));
  });

  it('is not a Tab stop when focus comes back from outside an open list', async () => {
    document.querySelector<HTMLElement>('#after')?.focus();
    // gh-combobox closes once the focus leaves it (GHD-134), so only gh-select stays open.
    await host.updateComplete;
    expect(control.getAttribute('aria-expanded')).toBe(String(tag === 'gh-select'));
    await userEvent.tab({ shift: true });
    expect(host.shadowRoot?.activeElement).toBe(control);
  });

  it('keeps focus on the control when an option is clicked', async () => {
    const focusLost = vi.fn();
    control.addEventListener('blur', focusLost);
    await userEvent.click(lastOption);
    expect(host.value).toBe('o60');
    expect(focusLost).not.toHaveBeenCalled();
    expect(host.shadowRoot?.activeElement).toBe(control);
  });
});
