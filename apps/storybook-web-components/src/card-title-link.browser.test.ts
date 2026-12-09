/**
 * GHD-83: a gh-card whose title heading holds the card's link. The link's
 * overlay and styles need a real layout engine (hit testing, the cascade into
 * light DOM, :focus-visible), so this runs in Chromium rather than jsdom.
 */
/// <reference types="@vitest/browser/providers/playwright" />
import '@ghds/tokens/css';
import '@ghds/web-components/card';
import { userEvent } from '@vitest/browser/context';
import { afterEach, describe, expect, it } from 'vitest';

type Upgraded = HTMLElement & { updateComplete: Promise<boolean> };

const CARD = `<gh-card title-link style="display: block; width: 320px;" VARIANT>
  <h3 slot="title"><a href="#tokens">Tokens</a></h3>
  <p>Colours, spacing and type, from one source.</p>
</gh-card>`;

async function render(variant = ''): Promise<Upgraded> {
  document.body.innerHTML = `<style>gh-card::part(content) { transition: none; }</style>
    <button>before</button>${CARD.replace('VARIANT', variant)}`;
  const el = document.querySelector('gh-card') as Upgraded;
  await el.updateComplete;
  return el;
}

/**
 * Real clicks on the link, counted and kept from navigating. `force` skips
 * Playwright's check that the target element itself receives the click: the
 * overlay covering it is the point.
 */
function countClicks(anchor: HTMLAnchorElement): () => number {
  let clicks = 0;
  anchor.addEventListener('click', (event) => {
    clicks += 1;
    event.preventDefault();
  });
  return () => clicks;
}

/**
 * A forced click `inset` px inside the bottom-right corner of `element`, in
 * the surface padding. The hover lift (`comp.card.hover.lift`, with a turn)
 * moves the paper up under the pointer, so the point keeps clear of the edge.
 */
async function clickCorner(element: HTMLElement, inset: number): Promise<void> {
  const box = element.getBoundingClientRect();
  await userEvent.click(element, {
    force: true,
    position: { x: box.width - inset, y: box.height - inset },
  });
}

function liftOf(element: Element): number {
  return new DOMMatrix(getComputedStyle(element).transform).m42;
}

describe('gh-card title link in Chromium (GHD-83)', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it.each(['', 'variant="sticky"', 'variant="lined"'])(
    'makes the whole %s card follow the link',
    async (variant) => {
      const el = await render(variant);
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      const paragraph = el.querySelector('p') as HTMLElement;
      const clicks = countClicks(anchor);
      // On the description, and in the surface padding at the far corner.
      await userEvent.click(paragraph, { force: true });
      expect(clicks()).toBe(1);
      await clickCorner(el, 16);
      expect(clicks()).toBe(2);
    },
  );

  it('styles the link as the title, with no page CSS', async () => {
    const el = await render();
    const heading = el.querySelector('h3') as HTMLElement;
    const anchor = el.querySelector('a') as HTMLAnchorElement;
    const probe = document.createElement('span');
    probe.style.fontFamily = 'var(--sys-typography-title-fontFamily)';
    probe.style.color = 'var(--sys-color-text-primary)';
    document.body.append(probe);
    const anchorStyle = getComputedStyle(anchor);
    expect(getComputedStyle(heading).fontFamily).toBe(getComputedStyle(probe).fontFamily);
    expect(anchorStyle.color).toBe(getComputedStyle(probe).color);
    expect(anchorStyle.textDecorationLine).toBe('none');
  });

  it('keeps the link color against a page rule for every link', async () => {
    const el = await render();
    const style = document.createElement('style');
    style.textContent = 'a { color: rgb(255, 0, 0); text-decoration: underline; }';
    document.head.append(style);
    try {
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      expect(getComputedStyle(anchor).color).not.toBe('rgb(255, 0, 0)');
      expect(getComputedStyle(anchor).textDecorationLine).toBe('none');
    } finally {
      style.remove();
    }
  });

  it('lifts on hover and draws the ring on the paper on keyboard focus', async () => {
    const el = await render();
    const content = el.shadowRoot?.querySelector('.content') as HTMLElement;
    const anchor = el.querySelector('a') as HTMLAnchorElement;
    await userEvent.hover(el.querySelector('p') as HTMLElement, { force: true });
    expect(liftOf(content)).toBeLessThan(0);
    await userEvent.unhover(el, { force: true });

    (document.querySelector('button') as HTMLButtonElement).focus();
    await userEvent.tab();
    await el.updateComplete;
    expect(document.activeElement).toBe(anchor);
    expect(getComputedStyle(anchor).outlineStyle).toBe('none');
    expect(getComputedStyle(content).outlineStyle).toBe('solid');
    expect(liftOf(content)).toBeLessThan(0);
  });

  // Cards aligned in a grid: the paper is taller than its content.
  it('follows the link below the content of a paper with a min-height', async () => {
    const el = await render();
    const style = document.createElement('style');
    style.textContent = 'gh-card::part(content) { min-height: 320px; }';
    document.head.append(style);
    try {
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      const clicks = countClicks(anchor);
      expect(el.getBoundingClientRect().height).toBeGreaterThanOrEqual(320);
      await clickCorner(el, 16);
      expect(clicks()).toBe(1);
    } finally {
      style.remove();
    }
  });

  // The overlay covers the paper itself, whatever its padding.
  it('does not follow the link outside a paper whose padding is overridden', async () => {
    const el = await render();
    const style = document.createElement('style');
    style.textContent = 'gh-card::part(content) { padding: 0; }';
    document.head.append(style);
    try {
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      const clicks = countClicks(anchor);
      const box = el.getBoundingClientRect();
      // 8px outside the bottom-right corner, on the page.
      const target = document.elementFromPoint(box.right + 8, box.bottom + 8);
      expect(target === el || el.contains(target)).toBe(false);
      await userEvent.click(document.body, {
        force: true,
        position: { x: box.right + 8, y: box.bottom + 8 },
      });
      expect(clicks()).toBe(0);
    } finally {
      style.remove();
    }
  });

  it('covers both sides of a lined card whose title runs right to left', async () => {
    const el = await render('variant="lined"');
    el.querySelector('h3')?.setAttribute('dir', 'rtl');
    await el.updateComplete;
    const anchor = el.querySelector('a') as HTMLAnchorElement;
    const clicks = countClicks(anchor);
    const box = el.getBoundingClientRect();
    await userEvent.click(el, { force: true, position: { x: 16, y: box.height - 16 } });
    await userEvent.click(el, { force: true, position: { x: box.width - 16, y: box.height - 16 } });
    expect(clicks()).toBe(2);
  });

  // A page's external-link icon rule must not shrink the overlay.
  it('keeps the overlay full size under a page rule that sizes link ::after', async () => {
    const el = await render();
    const style = document.createElement('style');
    style.textContent =
      'a::after { display: inline-block; inline-size: 1em; block-size: 1em; max-width: 1em; margin: 2px; pointer-events: none; background: red url(data:,x); }';
    document.head.append(style);
    try {
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      const clicks = countClicks(anchor);
      await clickCorner(el, 16);
      expect(clicks()).toBe(1);
      // An icon's background stays off the card-sized overlay.
      expect(getComputedStyle(anchor, '::after').backgroundImage).toBe('none');
      expect(getComputedStyle(anchor, '::after').backgroundColor).toBe('rgba(0, 0, 0, 0)');
    } finally {
      style.remove();
    }
  });

  it('does not follow a title link the page made unclickable', async () => {
    const el = await render();
    const anchor = el.querySelector('a') as HTMLAnchorElement;
    anchor.style.pointerEvents = 'none';
    const clicks = countClicks(anchor);
    await clickCorner(el, 16);
    expect(clicks()).toBe(0);
  });

  it('works in a card rendered in another shadow root', async () => {
    document.body.innerHTML = '<div id="outer"></div>';
    const outer = document.getElementById('outer') as HTMLElement;
    const shadow = outer.attachShadow({ mode: 'open' });
    shadow.innerHTML = CARD.replace('VARIANT', '');
    const el = shadow.querySelector('gh-card') as Upgraded;
    await el.updateComplete;
    const anchor = el.querySelector('a') as HTMLAnchorElement;
    const clicks = countClicks(anchor);
    await clickCorner(el, 16);
    expect(clicks()).toBe(1);
    expect(getComputedStyle(anchor).textDecorationLine).toBe('none');
  });
});
