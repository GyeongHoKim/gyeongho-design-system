/**
 * GHD-146: the colours a `gh-item` renders. jsdom does not compute inherited
 * colours or SVG paint, so this runs in Chromium. Expected colours come from the
 * token CSS variables, never hand-written values.
 */
/// <reference types="@vitest/browser/providers/playwright" />
import '@ghds/tokens/css';
import '@ghds/web-components/item';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** The computed colour a CSS variable resolves to, through a probe element. */
function tokenColor(variable: string): string {
  const probe = document.createElement('span');
  probe.style.color = `var(${variable})`;
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

describe.each(['light', 'dark'])('gh-item colours, %s theme (GHD-146)', (theme) => {
  let host: HTMLElement;
  const query = (selector: string) => host.shadowRoot?.querySelector(selector) as HTMLElement;

  beforeEach(async () => {
    document.documentElement.dataset.theme = theme;
    document.body.innerHTML =
      '<gh-item variant="outline"><span slot="media">★</span><span slot="title">Invoices</span><span slot="description">Billing history</span>Body</gh-item>';
    host = document.querySelector('gh-item') as HTMLElement;
    await vi.waitFor(() => expect(query('.sketch-stroke')).not.toBeNull());
  });

  afterEach(() => {
    delete document.documentElement.dataset.theme;
    document.body.replaceChildren();
  });

  it('draws the outline in the stroke token, as React does', () => {
    expect(getComputedStyle(query('.sketch-stroke')).stroke).toBe(
      tokenColor('--comp-item-stroke-default'),
    );
  });

  it('keeps the text in the text tokens', () => {
    const title = tokenColor('--comp-item-text-title');
    const slotted = (slot: string) => host.querySelector(`[slot="${slot}"]`) as HTMLElement;
    expect(getComputedStyle(slotted('title')).color).toBe(title);
    expect(getComputedStyle(slotted('description')).color).toBe(
      tokenColor('--comp-item-text-description'),
    );
    // Content without a colour of its own, such as the media and the default slot, inherits it.
    expect(getComputedStyle(slotted('media')).color).toBe(title);
    expect(getComputedStyle(query('.content')).color).toBe(title);
  });
});
