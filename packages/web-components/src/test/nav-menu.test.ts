import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhNavMenu, type GhNavMenuItem } from '../components/nav-menu.js';
import { cssTextOf, declares } from './css-rules.js';
import { cleanup, mount, press, setSize } from './fixture.js';

const ITEMS: GhNavMenuItem[] = [
  { href: '/design-style/', label: 'Design Style' },
  { href: '/foundations/', label: 'Foundations' },
  { href: '/principles/', label: 'Design Principles' },
  { href: '/ux-writing/', label: 'UX Writing' },
];

async function mountNavMenu(): Promise<GhNavMenu> {
  const el = await mount(new GhNavMenu());
  el.items = ITEMS;
  el.label = 'Design';
  await el.updateComplete;
  return el;
}

function trigger(el: GhNavMenu): HTMLButtonElement {
  return el.shadowRoot?.querySelector('.trigger') as HTMLButtonElement;
}

function panel(el: GhNavMenu): HTMLElement {
  return el.shadowRoot?.querySelector('.panel') as HTMLElement;
}

function links(el: GhNavMenu): HTMLAnchorElement[] {
  return Array.from(el.shadowRoot?.querySelectorAll<HTMLAnchorElement>('.link') ?? []);
}

function isOpen(el: GhNavMenu): boolean {
  return trigger(el).getAttribute('aria-expanded') === 'true';
}

async function openByClick(el: GhNavMenu): Promise<void> {
  trigger(el).click();
  await el.updateComplete;
}

describe('gh-nav-menu', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-nav-menu')).toBe(GhNavMenu);
  });

  it('renders a collapsed disclosure trigger controlling the panel', async () => {
    const el = await mountNavMenu();
    const t = trigger(el);
    expect(t.tagName).toBe('BUTTON');
    expect(t.getAttribute('type')).toBe('button');
    expect(t.getAttribute('aria-expanded')).toBe('false');
    expect(t.getAttribute('aria-controls')).toBe(panel(el).id);
    // A navigation disclosure does not announce a menu popup.
    expect(t.hasAttribute('aria-haspopup')).toBe(false);
    expect(t.textContent).toContain('Design');
  });

  it('opens on click and closes on a second click', async () => {
    const el = await mountNavMenu();
    await openByClick(el);
    expect(isOpen(el)).toBe(true);
    await openByClick(el);
    expect(isOpen(el)).toBe(false);
  });

  it('renders every item as a real <a href> inside a plain list', async () => {
    const el = await mountNavMenu();
    await openByClick(el);
    const anchors = links(el);
    expect(anchors).toHaveLength(4);
    anchors.forEach((a, i) => {
      expect(a.tagName).toBe('A');
      expect(a.getAttribute('href')).toBe(ITEMS[i]?.href);
      expect(a.textContent?.trim()).toBe(ITEMS[i]?.label);
      // Links are in the natural tab order (no roving tabindex).
      expect(a.hasAttribute('tabindex')).toBe(false);
      expect(a.parentElement?.tagName).toBe('LI');
    });
    expect(panel(el).querySelector('ul')?.children).toHaveLength(4);
  });

  it('never renders role="menu" or role="menuitem" (regression guard)', async () => {
    const el = await mountNavMenu();
    const root = el.shadowRoot as ShadowRoot;
    const menuRoles = '[role="menu"], [role="menuitem"], [role="menubar"], [aria-haspopup="menu"]';
    expect(root.querySelectorAll(menuRoles)).toHaveLength(0);
    await openByClick(el);
    expect(root.querySelectorAll(menuRoles)).toHaveLength(0);
    expect(el.querySelectorAll(menuRoles)).toHaveLength(0);
  });

  it('closes on Escape from a link and returns focus to the trigger', async () => {
    const el = await mountNavMenu();
    await openByClick(el);
    links(el)[1]?.focus();
    const event = press(links(el)[1] as HTMLElement, 'Escape');
    await el.updateComplete;
    expect(event.defaultPrevented).toBe(true);
    expect(isOpen(el)).toBe(false);
    expect(el.shadowRoot?.activeElement).toBe(trigger(el));
  });

  it('closes on Escape from the trigger', async () => {
    const el = await mountNavMenu();
    await openByClick(el);
    trigger(el).focus();
    press(trigger(el), 'Escape');
    await el.updateComplete;
    expect(isOpen(el)).toBe(false);
  });

  it('stops Escape at the open component so an enclosing container stays open', async () => {
    const el = await mountNavMenu();
    const onParentKeyDown = vi.fn();
    document.body.addEventListener('keydown', onParentKeyDown);
    await openByClick(el);
    press(trigger(el), 'Escape');
    await el.updateComplete;
    await openByClick(el);
    links(el)[1]?.focus();
    press(links(el)[1] as HTMLElement, 'Escape');
    await el.updateComplete;
    document.body.removeEventListener('keydown', onParentKeyDown);
    expect(isOpen(el)).toBe(false);
    expect(onParentKeyDown).not.toHaveBeenCalled();
  });

  it('closes on an outside pointerdown without stealing focus', async () => {
    const el = await mountNavMenu();
    const outside = document.createElement('button');
    document.body.append(outside);
    await openByClick(el);
    outside.focus();
    outside.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));
    await el.updateComplete;
    expect(isOpen(el)).toBe(false);
    expect(document.activeElement).toBe(outside);
  });

  it('stays open on a pointerdown inside the panel', async () => {
    const el = await mountNavMenu();
    await openByClick(el);
    panel(el).dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));
    await el.updateComplete;
    expect(isOpen(el)).toBe(true);
  });

  it('ArrowDown on the trigger opens and focuses the first link', async () => {
    const el = await mountNavMenu();
    trigger(el).focus();
    press(trigger(el), 'ArrowDown');
    await el.updateComplete;
    await el.updateComplete;
    expect(isOpen(el)).toBe(true);
    expect(el.shadowRoot?.activeElement).toBe(links(el)[0]);
  });

  it('ArrowUp on the trigger opens and focuses the last link', async () => {
    const el = await mountNavMenu();
    trigger(el).focus();
    press(trigger(el), 'ArrowUp');
    await el.updateComplete;
    await el.updateComplete;
    expect(el.shadowRoot?.activeElement).toBe(links(el)[3]);
  });

  it('Arrow / Home / End move focus between links (wrapping)', async () => {
    const el = await mountNavMenu();
    await openByClick(el);
    const anchors = links(el);
    anchors[0]?.focus();
    press(anchors[0] as HTMLElement, 'ArrowDown');
    expect(el.shadowRoot?.activeElement).toBe(anchors[1]);
    press(anchors[1] as HTMLElement, 'End');
    expect(el.shadowRoot?.activeElement).toBe(anchors[3]);
    press(anchors[3] as HTMLElement, 'ArrowDown');
    expect(el.shadowRoot?.activeElement).toBe(anchors[0]);
    press(anchors[0] as HTMLElement, 'ArrowUp');
    expect(el.shadowRoot?.activeElement).toBe(anchors[3]);
    press(anchors[3] as HTMLElement, 'Home');
    expect(el.shadowRoot?.activeElement).toBe(anchors[0]);
  });

  it('leaves Tab to the browser and closes when focus leaves the component', async () => {
    const el = await mountNavMenu();
    const after = document.createElement('a');
    after.href = '#after';
    document.body.append(after);
    await openByClick(el);
    const last = links(el)[3] as HTMLAnchorElement;
    last.focus();
    const tab = press(last, 'Tab');
    expect(tab.defaultPrevented).toBe(false);
    // Tab past the last link: focus moves outside the component.
    after.focus();
    await el.updateComplete;
    expect(isOpen(el)).toBe(false);
    expect(document.activeElement).toBe(after);
  });

  it('stays open while focus moves between its own links', async () => {
    const el = await mountNavMenu();
    await openByClick(el);
    links(el)[0]?.focus();
    links(el)[1]?.focus();
    await el.updateComplete;
    expect(isOpen(el)).toBe(true);
  });

  it('clicking a link navigates natively and closes the panel', async () => {
    const el = await mountNavMenu();
    await openByClick(el);
    const navigations: { href: string; prevented: boolean }[] = [];
    const listener = (event: MouseEvent) => {
      const anchor = event
        .composedPath()
        .find((n): n is HTMLAnchorElement => n instanceof HTMLAnchorElement);
      if (anchor) {
        navigations.push({
          href: anchor.getAttribute('href') ?? '',
          prevented: event.defaultPrevented,
        });
        event.preventDefault(); // keep jsdom from navigating
      }
    };
    window.addEventListener('click', listener);
    links(el)[2]?.click();
    window.removeEventListener('click', listener);
    await el.updateComplete;
    expect(navigations).toEqual([{ href: '/principles/', prevented: false }]);
    expect(isOpen(el)).toBe(false);
  });

  it('renders the trigger sketch once measured', async () => {
    const el = await mountNavMenu();
    await setSize(el, 120, 40);
    expect(el.shadowRoot?.querySelector('.trigger svg')).not.toBeNull();
  });

  it('removes its document listener when disconnected', async () => {
    const el = await mountNavMenu();
    await openByClick(el);
    const remove = vi.spyOn(document, 'removeEventListener');
    el.remove();
    expect(remove).toHaveBeenCalledWith('pointerdown', expect.any(Function));
    remove.mockRestore();
  });

  it('reattaches closed after being removed while open', async () => {
    const el = await mountNavMenu();
    await openByClick(el);
    el.remove();
    document.body.appendChild(el);
    await el.updateComplete;
    expect(isOpen(el)).toBe(false);
  });

  it('does not anchor the panel when closed before the open render settles', async () => {
    const el = await mountNavMenu();
    const add = vi.spyOn(window, 'addEventListener');
    trigger(el).click();
    trigger(el).click();
    await el.updateComplete;
    await Promise.resolve();
    expect(isOpen(el)).toBe(false);
    expect(add.mock.calls.some(([type]) => type === 'resize' || type === 'scroll')).toBe(false);
    add.mockRestore();
  });

  it('marks the exact current link with aria-current="page" and the trigger as current', async () => {
    const el = await mountNavMenu();
    el.current = '/foundations';
    await el.updateComplete;
    const marked = links(el).filter((a) => a.getAttribute('aria-current') === 'page');
    expect(marked.map((a) => a.getAttribute('href'))).toEqual(['/foundations/']);
    expect(trigger(el).classList.contains('current')).toBe(true);
  });

  it('marks only the trigger when the current path is below a link', async () => {
    const el = await mountNavMenu();
    el.current = '/foundations/motion/?tab=1#top';
    await el.updateComplete;
    expect(links(el).some((a) => a.hasAttribute('aria-current'))).toBe(false);
    expect(trigger(el).classList.contains('current')).toBe(true);
  });

  it('clears the marks when the current attribute is removed', async () => {
    const el = await mountNavMenu();
    el.setAttribute('current', '/foundations');
    await el.updateComplete;
    expect(trigger(el).classList.contains('current')).toBe(true);
    el.removeAttribute('current');
    await el.updateComplete;
    expect(links(el).some((a) => a.hasAttribute('aria-current'))).toBe(false);
    expect(trigger(el).classList.contains('current')).toBe(false);
  });

  it('marks nothing when current matches no link or is empty', async () => {
    const el = await mountNavMenu();
    expect(trigger(el).classList.contains('current')).toBe(false);
    el.current = '/foundations-extra/';
    await el.updateComplete;
    expect(links(el).some((a) => a.hasAttribute('aria-current'))).toBe(false);
    expect(trigger(el).classList.contains('current')).toBe(false);
  });

  it('never marks hash- or query-only hrefs as current on the home page', async () => {
    const el = await mount(new GhNavMenu());
    el.items = [
      { href: '#', label: 'Placeholder' },
      { href: '#section', label: 'Section' },
      { href: '?tab=x', label: 'Tab' },
    ];
    el.label = 'Design';
    el.current = '/';
    await el.updateComplete;
    expect(links(el).some((a) => a.hasAttribute('aria-current'))).toBe(false);
    expect(trigger(el).classList.contains('current')).toBe(false);
  });

  it('sizes the panel from the comp.menu.panel.minWidth token', () => {
    const css = cssTextOf(GhNavMenu.styles);
    expect(declares(css, '.panel', 'min-width', '--comp-menu-panel-minWidth')).toBe(true);
    expect(css).not.toMatch(/min-width:\s*\d/);
  });
});
