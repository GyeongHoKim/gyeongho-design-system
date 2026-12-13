/**
 * GHD-130: the colours the `gh-select` trigger renders in each state. jsdom does
 * not compute `:hover`, inherited colours or SVG paint, so this runs in Chromium.
 * Expected colours come from the token CSS variables, never hand-written values.
 */
/// <reference types="@vitest/browser/providers/playwright" />
import '@ghds/tokens/css';
import '@ghds/web-components/select';
import { userEvent } from '@vitest/browser/context';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Host = HTMLElement & { options: unknown[]; updateComplete: Promise<boolean> };

/** The computed colour a CSS variable resolves to, through a probe element. */
function tokenColor(variable: string): string {
  const probe = document.createElement('span');
  probe.style.color = `var(${variable})`;
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

describe.each(['light', 'dark'])('gh-select trigger colours, %s theme (GHD-130)', (theme) => {
  let host: Host;
  const query = (selector: string) => host.shadowRoot?.querySelector(selector) as HTMLElement;
  const stroke = () => getComputedStyle(query('.sketch-stroke')).stroke;
  const fill = () => getComputedStyle(query('.sketch-fill')).fill;

  async function render(attributes = ''): Promise<void> {
    document.body.innerHTML = `<p id="away">Away</p><gh-select label="Fruit" ${attributes}></gh-select>`;
    host = document.querySelector('gh-select') as Host;
    host.options = [{ value: 'a', label: 'Apple' }];
    await vi.waitFor(() => expect(query('.sketch-stroke')).not.toBeNull());
    await userEvent.hover(document.querySelector('#away') as HTMLElement);
  }

  beforeEach(() => {
    document.documentElement.dataset.theme = theme;
  });

  afterEach(() => {
    delete document.documentElement.dataset.theme;
    document.body.replaceChildren();
  });

  it('follows the state with the outline, and keeps the text and chevron in the text colour', async () => {
    await render('value="a"');
    const text = tokenColor('--comp-select-trigger-text-default');
    const expectTextColour = () => {
      expect(getComputedStyle(query('.trigger')).color).toBe(text);
      expect(getComputedStyle(query('.chevron')).color).toBe(text);
    };
    expect(stroke()).toBe(tokenColor('--comp-select-trigger-stroke-default'));
    expectTextColour();

    await userEvent.hover(query('.trigger'));
    expect(stroke()).toBe(tokenColor('--comp-select-trigger-stroke-hover'));
    expectTextColour();

    // Focus wins over hover, as in React.
    query('.trigger').focus();
    expect(stroke()).toBe(tokenColor('--comp-select-trigger-stroke-focus'));
    expectTextColour();

    query('.trigger').blur();
    await userEvent.hover(document.querySelector('#away') as HTMLElement);
    expect(stroke()).toBe(tokenColor('--comp-select-trigger-stroke-default'));
  });

  it('fills the trigger with the background token', async () => {
    await render();
    expect(fill()).toBe(tokenColor('--comp-select-trigger-bg-default'));
  });

  it.each(['', 'disabled'])(
    'paints the text and chevron above the background %s',
    async (state) => {
      await render(`value="a" ${state}`);
      // The sketch ignores the pointer. Let it take hits, to ask what is drawn on top.
      query('.sketch').style.pointerEvents = 'auto';
      for (const selector of ['.trigger > span', '.chevron']) {
        const box = query(selector).getBoundingClientRect();
        const top = host.shadowRoot?.elementFromPoint(
          box.left + box.width / 2,
          box.top + box.height / 2,
        );
        expect(top?.closest('.sketch'), selector).toBeNull();
      }
    },
  );

  it('uses the disabled tokens when disabled, also under the pointer', async () => {
    await render('disabled');
    await userEvent.hover(query('.trigger'), { force: true });
    expect(stroke()).toBe(tokenColor('--comp-select-trigger-stroke-disabled'));
    expect(fill()).toBe(tokenColor('--comp-select-trigger-bg-disabled'));
    expect(getComputedStyle(query('.chevron')).color).toBe(
      tokenColor('--comp-select-trigger-text-disabled'),
    );
  });
});
