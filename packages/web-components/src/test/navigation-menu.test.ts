import { toPx } from '@ghds/core';
import { tokens } from '@ghds/tokens';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhNavigationMenu } from '../components/navigation-menu.js';
import { cssTextOf, declares } from './css-rules.js';
import { cleanup, controlledBy, mount, press, settle } from './fixture.js';

const ITEMS = [
  { label: 'Home', href: '/' },
  {
    label: 'Products',
    children: [
      { label: 'Web', href: '/web' },
      { label: 'Mobile', href: '/mobile' },
    ],
  },
];

async function mountNav(): Promise<GhNavigationMenu> {
  const el = await mount(new GhNavigationMenu());
  el.items = ITEMS;
  el.label = 'Primary';
  await el.updateComplete;
  return el;
}

/** The top-level link or dropdown trigger with this text. */
function topItem(el: GhNavigationMenu, label: string): HTMLElement {
  const nav = el.shadowRoot?.querySelector('nav');
  const match = [...(nav?.querySelectorAll<HTMLElement>('a, button') ?? [])].find(
    (candidate) => candidate.textContent?.trim() === label,
  );
  if (!match) {
    throw new Error(`no top-level item labelled "${label}"`);
  }
  return match;
}

const products = (el: GhNavigationMenu) => topItem(el, 'Products');
/** The sub-links of the open dropdown. */
function subLinks(el: GhNavigationMenu): HTMLAnchorElement[] {
  return [...(el.shadowRoot?.querySelectorAll<HTMLAnchorElement>('[role="menuitem"]') ?? [])];
}

const isOpen = (el: GhNavigationMenu) => products(el).getAttribute('aria-expanded') === 'true';

/**
 * A dropdown trigger has no ARIA state for "contains the current page", so
 * the highlight is only visible as this class.
 */
const isMarkedCurrent = (trigger: Element) => trigger.classList.contains('current');

async function openProducts(el: GhNavigationMenu): Promise<void> {
  products(el).click();
  await el.updateComplete;
  expect(isOpen(el)).toBe(true);
}

describe('gh-navigation-menu', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it('registers as a custom element', () => {
    expect(customElements.get('gh-navigation-menu')).toBe(GhNavigationMenu);
  });

  it('renders direct links and dropdown triggers', async () => {
    const el = await mountNav();
    expect(el.shadowRoot?.querySelector('nav')?.getAttribute('aria-label')).toBe('Primary');
    expect(topItem(el, 'Home').getAttribute('href')).toBe('/');
    expect(products(el).getAttribute('aria-haspopup')).toBe('true');
    expect(isOpen(el)).toBe(false);
  });

  it('opens the shared panel with sub-links on trigger click', async () => {
    const el = await mountNav();
    await openProducts(el);
    const links = subLinks(el);
    expect(links).toHaveLength(2);
    expect(links[0]?.getAttribute('href')).toBe('/web');
  });

  it('closes on a second trigger click', async () => {
    const el = await mountNav();
    await openProducts(el);
    products(el).click();
    await el.updateComplete;
    expect(isOpen(el)).toBe(false);
  });

  it('opens when the pointer enters a dropdown trigger', async () => {
    const el = await mountNav();
    products(el).dispatchEvent(new MouseEvent('mouseenter'));
    await el.updateComplete;
    expect(isOpen(el)).toBe(true);
  });

  it('closes on Escape', async () => {
    const el = await mountNav();
    await openProducts(el);
    press(products(el), 'Escape');
    await el.updateComplete;
    expect(isOpen(el)).toBe(false);
  });

  it('ArrowRight and ArrowLeft move focus across the top-level items and wrap', async () => {
    const el = await mountNav();
    const home = topItem(el, 'Home');
    home.focus();
    const right = press(home, 'ArrowRight');
    expect(right.defaultPrevented).toBe(true);
    expect(el.shadowRoot?.activeElement).toBe(products(el));
    press(products(el), 'ArrowRight');
    expect(el.shadowRoot?.activeElement).toBe(home);
    press(home, 'ArrowLeft');
    expect(el.shadowRoot?.activeElement).toBe(products(el));
  });

  it('closes on a pointerdown outside', async () => {
    const el = await mountNav();
    await openProducts(el);
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));
    await el.updateComplete;
    expect(isOpen(el)).toBe(false);
  });

  it('stays open on a pointerdown inside', async () => {
    const el = await mountNav();
    await openProducts(el);
    subLinks(el)[0]?.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));
    await el.updateComplete;
    expect(isOpen(el)).toBe(true);
  });

  it('hangs the dropdown below its trigger by the xs spacing', async () => {
    const el = await mountNav();
    await openProducts(el);
    await settle(el);
    // jsdom lays the trigger out as an empty box at the origin.
    expect(controlledBy(el, products(el)).style.top).toBe(`${toPx(tokens.sys.spacing.xs)}px`);
  });

  it('removes its document listener when disconnected', async () => {
    const el = await mountNav();
    const add = vi.spyOn(document, 'addEventListener');
    await openProducts(el);
    const listener = add.mock.calls.find(([type]) => type === 'pointerdown')?.[1];
    expect(listener).toBeTypeOf('function');
    const remove = vi.spyOn(document, 'removeEventListener');
    el.remove();
    expect(remove).toHaveBeenCalledWith('pointerdown', listener);
  });

  describe('current-page highlighting', () => {
    const homeIsCurrent = (el: GhNavigationMenu) =>
      topItem(el, 'Home').getAttribute('aria-current') === 'page';

    it('marks a standalone link current only on an exact path match', async () => {
      const el = await mountNav();
      el.current = '/';
      await el.updateComplete;
      expect(homeIsCurrent(el)).toBe(true);
    });

    it('does not mark a root link current on a descendant page', async () => {
      const el = await mountNav();
      el.current = '/web';
      await el.updateComplete;
      expect(topItem(el, 'Home').hasAttribute('aria-current')).toBe(false);
    });

    it('highlights a dropdown group when a child is an ancestor of the current path', async () => {
      const el = await mount(new GhNavigationMenu());
      el.items = [
        { label: 'Home', href: '/' },
        { label: 'Library', children: [{ label: 'Components', href: '/components' }] },
      ];
      el.current = '/components/button';
      await el.updateComplete;
      expect(isMarkedCurrent(topItem(el, 'Library'))).toBe(true);
      // The root link stays un-highlighted even though the path starts with '/'.
      expect(homeIsCurrent(el)).toBe(false);
    });

    it('sets aria-current="page" on a leaf link only on an exact match', async () => {
      const el = await mountNav();
      el.current = '/web';
      await el.updateComplete;
      await openProducts(el);
      const [web, mobile] = subLinks(el);
      expect(web?.getAttribute('aria-current')).toBe('page');
      expect(mobile?.hasAttribute('aria-current')).toBe(false);
    });

    it('ignores a trailing slash when matching', async () => {
      const el = await mountNav();
      el.current = '/mobile/';
      await el.updateComplete;
      await openProducts(el);
      expect(subLinks(el)[1]?.getAttribute('aria-current')).toBe('page');
    });

    it('ignores a query string and hash when matching', async () => {
      const el = await mountNav();
      el.current = '/mobile/?tab=specs#install';
      await el.updateComplete;
      await openProducts(el);
      expect(subLinks(el)[1]?.getAttribute('aria-current')).toBe('page');
    });

    it('never marks hash- or query-only hrefs as current on the home page', async () => {
      const el = await mount(new GhNavigationMenu());
      el.items = [
        { label: 'Placeholder', href: '#' },
        { label: 'Tab', href: '?tab=x' },
        { label: 'More', children: [{ label: 'Section', href: '#section' }] },
      ];
      el.current = '/';
      await el.updateComplete;
      expect(topItem(el, 'Placeholder').hasAttribute('aria-current')).toBe(false);
      expect(topItem(el, 'Tab').hasAttribute('aria-current')).toBe(false);
      expect(isMarkedCurrent(topItem(el, 'More'))).toBe(false);
      topItem(el, 'More').click();
      await el.updateComplete;
      expect(subLinks(el)[0]?.hasAttribute('aria-current')).toBe(false);
    });

    it('highlights nothing when current is unset', async () => {
      const el = await mountNav();
      expect(topItem(el, 'Home').hasAttribute('aria-current')).toBe(false);
      expect(isMarkedCurrent(products(el))).toBe(false);
    });

    it('clears the highlight when the current attribute is removed', async () => {
      const el = await mountNav();
      el.setAttribute('current', '/');
      await el.updateComplete;
      expect(homeIsCurrent(el)).toBe(true);
      el.removeAttribute('current');
      await el.updateComplete;
      expect(homeIsCurrent(el)).toBe(false);
    });
  });

  it('sizes the panel from the --comp-navigationMenu-panel-minWidth token', () => {
    const css = cssTextOf(GhNavigationMenu.styles);
    expect(declares(css, '.panel', 'min-width', '--comp-navigationMenu-panel-minWidth')).toBe(true);
    expect(css).not.toMatch(/min-width:\s*\d/);
  });
});
