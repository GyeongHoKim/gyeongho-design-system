/**
 * GHD-71: light-DOM link mode behaviour that needs a real layout engine
 * (CSS cascade, hit testing, :focus-visible), so it runs in Chromium rather
 * than jsdom.
 */
/// <reference types="@vitest/browser/providers/playwright" />
import '@ghds/tokens/css';
import '@ghds/web-components/button';
import '@ghds/web-components/card';
import { userEvent } from '@vitest/browser/context';
import { afterEach, describe, expect, it } from 'vitest';

type Upgraded = HTMLElement & { updateComplete: Promise<boolean> };

async function render<T extends Upgraded>(markup: string, selector: string): Promise<T> {
  document.body.innerHTML = markup;
  const el = document.querySelector(selector) as T;
  await el.updateComplete;
  return el;
}

/** The vertical translation of an element's computed transform (negative = lifted). */
function liftOf(element: Element): number {
  return new DOMMatrix(getComputedStyle(element).transform).m42;
}

describe('light-DOM link mode in Chromium (GHD-71)', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('swallows a real pointer click on a disabled link button', async () => {
    const el = await render<Upgraded>(
      '<gh-button disabled><a href="#start">Get started</a></gh-button>',
      'gh-button',
    );
    let clicks = 0;
    el.addEventListener('click', () => {
      clicks += 1;
    });
    // The anchor has pointer-events: none, so the click lands on the button's
    // own box (the host). The browser itself suppresses user clicks on a
    // disabled form-associated custom element, so nothing reaches listeners.
    await userEvent.click(el);
    expect(clicks).toBe(0);
    expect(location.hash).not.toBe('#start');
  });

  it.each([
    ['sticky', 'light-DOM'],
    ['lined', 'light-DOM'],
    ['sticky', 'href'],
    ['lined', 'href'],
  ] as const)(
    'lifts a tilted %s %s link card on keyboard focus, like on hover',
    async (variant, kind) => {
      const markup =
        kind === 'href'
          ? `<gh-card variant="${variant}" tilt="left" href="#docs"><h3>Docs</h3></gh-card>`
          : `<gh-card variant="${variant}" tilt="left"><a href="#docs"><h3>Docs</h3></a></gh-card>`;
      const el = await render<Upgraded>(
        `<style>gh-card::part(content) { transition: none; }</style><button>before</button>${markup}`,
        'gh-card',
      );
      const content = el.shadowRoot?.querySelector('.content') as HTMLElement;
      // Resting: tilted (rotated) but not lifted.
      expect(new DOMMatrix(getComputedStyle(content).transform).b).not.toBe(0);
      expect(liftOf(content)).toBe(0);
      (document.querySelector('button') as HTMLButtonElement).focus();
      await userEvent.tab();
      await el.updateComplete;
      expect(liftOf(content)).toBeLessThan(0);
    },
  );
});
