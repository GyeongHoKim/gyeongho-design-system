import { afterEach, describe, expect, it } from 'vitest';
import { GhNavigationMenu } from '../components/navigation-menu.js';
import { cleanup, mount } from './fixture.js';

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

describe('gh-navigation-menu', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-navigation-menu')).toBe(GhNavigationMenu);
  });

  it('renders direct links and dropdown triggers', async () => {
    const el = await mountNav();
    expect(el.shadowRoot?.querySelector('nav')?.getAttribute('aria-label')).toBe('Primary');
    expect(el.shadowRoot?.querySelector('a.top')?.getAttribute('href')).toBe('/');
    const trigger = el.shadowRoot?.querySelector('button.top');
    expect(trigger?.getAttribute('aria-haspopup')).toBe('true');
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');
  });

  it('opens the shared panel with sub-links on trigger click', async () => {
    const el = await mountNav();
    (el.shadowRoot?.querySelector('button.top') as HTMLButtonElement).click();
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('button.top')?.getAttribute('aria-expanded')).toBe('true');
    const links = el.shadowRoot?.querySelectorAll('.panel .link');
    expect(links?.length).toBe(2);
    expect(links?.[0]?.getAttribute('href')).toBe('/web');
  });

  describe('current-page highlighting', () => {
    it('marks a standalone link current only on an exact path match', async () => {
      const el = await mountNav();
      el.current = '/';
      await el.updateComplete;
      const home = el.shadowRoot?.querySelector('a.top');
      expect(home?.classList.contains('current')).toBe(true);
      expect(home?.getAttribute('aria-current')).toBe('page');
    });

    it('does not mark a root link current on a descendant page', async () => {
      const el = await mountNav();
      el.current = '/web';
      await el.updateComplete;
      const home = el.shadowRoot?.querySelector('a.top');
      expect(home?.classList.contains('current')).toBe(false);
      expect(home?.getAttribute('aria-current')).toBeNull();
    });

    it('highlights a dropdown group when a child is an ancestor of the current path', async () => {
      const el = await mount(new GhNavigationMenu());
      el.items = [
        { label: 'Home', href: '/' },
        { label: 'Library', children: [{ label: 'Components', href: '/components' }] },
      ];
      el.current = '/components/button';
      await el.updateComplete;
      expect(el.shadowRoot?.querySelector('button.top')?.classList.contains('current')).toBe(true);
      // The root link stays un-highlighted even though the path starts with '/'.
      expect(el.shadowRoot?.querySelector('a.top')?.classList.contains('current')).toBe(false);
    });

    it('sets aria-current="page" on a leaf link only on an exact match', async () => {
      const el = await mountNav();
      el.current = '/web';
      await el.updateComplete;
      (el.shadowRoot?.querySelector('button.top') as HTMLButtonElement).click();
      await el.updateComplete;
      const links = el.shadowRoot?.querySelectorAll('.panel .link');
      expect(links?.[0]?.getAttribute('aria-current')).toBe('page'); // /web
      expect(links?.[1]?.getAttribute('aria-current')).toBeNull(); // /mobile
    });

    it('ignores a trailing slash when matching', async () => {
      const el = await mountNav();
      el.current = '/mobile/';
      await el.updateComplete;
      (el.shadowRoot?.querySelector('button.top') as HTMLButtonElement).click();
      await el.updateComplete;
      const links = el.shadowRoot?.querySelectorAll('.panel .link');
      expect(links?.[1]?.getAttribute('aria-current')).toBe('page'); // /mobile matches /mobile/
    });

    it('ignores a query string and hash when matching', async () => {
      const el = await mountNav();
      el.current = '/mobile/?tab=specs#install';
      await el.updateComplete;
      (el.shadowRoot?.querySelector('button.top') as HTMLButtonElement).click();
      await el.updateComplete;
      const links = el.shadowRoot?.querySelectorAll('.panel .link');
      expect(links?.[1]?.getAttribute('aria-current')).toBe('page');
    });

    // GHD-73: `/[?#].*$/` and `/\/+$/` backtrack quadratically on long runs of
    // `#` or `?` (followed by a newline) and `/` (followed by a non-slash). A
    // 20,000-character path takes about a second with those regexes; the
    // linear scan finishes in a few milliseconds.
    // A path that is all query/hash normalizes to `/`, so Home is current.
    it.each([
      ['a long run of "#"', `${'#'.repeat(20_000)}\n`, true],
      ['a long run of "?"', `${'?'.repeat(20_000)}\n`, true],
      ['a long run of "/"', `${'/'.repeat(20_000)}x`, false],
    ])('normalizes %s in linear time', async (_name, path, homeCurrent) => {
      const el = await mountNav();
      const start = performance.now();
      el.current = path;
      await el.updateComplete;
      expect(performance.now() - start).toBeLessThan(250);
      expect(el.shadowRoot?.querySelector('a.top')?.classList.contains('current')).toBe(
        homeCurrent,
      );
    });

    it('highlights nothing when current is unset', async () => {
      const el = await mountNav();
      expect(el.shadowRoot?.querySelector('a.top')?.classList.contains('current')).toBe(false);
      expect(el.shadowRoot?.querySelector('button.top')?.classList.contains('current')).toBe(false);
    });
  });

  it('sizes the panel from the --comp-navigationMenu-panel-minWidth token', () => {
    const cssText = ([GhNavigationMenu.styles] as unknown[])
      .flat(Infinity)
      .map((r) => (r as { cssText: string }).cssText)
      .join('\n');
    expect(cssText).toContain('min-width: var(--comp-navigationMenu-panel-minWidth)');
    expect(cssText).not.toMatch(/min-width:\s*\d/);
  });
});
