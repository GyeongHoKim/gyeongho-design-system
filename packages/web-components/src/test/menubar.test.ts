import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GhMenu } from '../components/menu.js';
import type { GhMenubarSelectDetail } from '../components/menubar.js';
import { GhMenubar } from '../components/menubar.js';
import { cleanup, eventDetails, mount, press } from './fixture.js';
import { internalsOf } from './internals.js';

const MENUS = [
  {
    label: 'File',
    items: [
      { value: 'new', label: 'New' },
      { value: 'open', label: 'Open' },
    ],
  },
  { label: 'Edit', items: [{ value: 'undo', label: 'Undo' }] },
];

async function mountBar(): Promise<GhMenubar> {
  const el = await mount(new GhMenubar());
  el.menus = MENUS;
  el.label = 'Main';
  await el.updateComplete;
  return el;
}

function firstMenu(bar: GhMenubar): GhMenu {
  const menu = bar.shadowRoot?.querySelector<GhMenu>('gh-menu');
  if (!menu) throw new Error('expected a gh-menu in the menubar');
  return menu;
}

function triggerOf(menu: GhMenu): HTMLButtonElement {
  const trigger = menu.shadowRoot?.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]');
  if (!trigger) throw new Error('expected a menu trigger');
  return trigger;
}

function menuitemNamed(menu: GhMenu, name: string): HTMLElement {
  const items = menu.shadowRoot?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [];
  const item = Array.from(items).find((el) => el.textContent?.trim() === name);
  if (!item) throw new Error(`expected a menuitem named ${name}`);
  return item;
}

async function openFirstMenu(bar: GhMenubar): Promise<GhMenu> {
  const menu = firstMenu(bar);
  triggerOf(menu).click();
  await menu.updateComplete;
  expect(triggerOf(menu).getAttribute('aria-expanded')).toBe('true');
  return menu;
}

const pointerdown = (): Event => new Event('pointerdown', { bubbles: true, composed: true });

describe('gh-menubar', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-menubar')).toBe(GhMenubar);
  });

  it('exposes menubar semantics and renders a menu per entry', async () => {
    const el = await mountBar();
    expect(internalsOf(el).role).toBe('menubar');
    expect(el.shadowRoot?.querySelectorAll('gh-menu').length).toBe(2);
  });

  it('moves focus between menu triggers with ArrowRight and ArrowLeft, wrapping', async () => {
    const el = await mountBar();
    const [file, edit] = [...(el.shadowRoot?.querySelectorAll<GhMenu>('gh-menu') ?? [])];
    if (!file || !edit) throw new Error('expected two menus');
    const focusedMenu = (): Element | null | undefined => el.shadowRoot?.activeElement;
    triggerOf(file).focus();
    const right = press(triggerOf(file), 'ArrowRight');
    expect(right.defaultPrevented).toBe(true);
    expect(focusedMenu()).toBe(edit);
    expect(edit.shadowRoot?.activeElement).toBe(triggerOf(edit));
    press(triggerOf(edit), 'ArrowRight');
    expect(focusedMenu()).toBe(file);
    press(triggerOf(file), 'ArrowLeft');
    expect(focusedMenu()).toBe(edit);
  });

  it('skips a disabled menu with the arrow keys', async () => {
    const el = await mount(new GhMenubar());
    const undo = [{ value: 'undo', label: 'Undo' }];
    el.menus = [
      { label: 'File', items: undo },
      { label: 'Edit', items: undo, disabled: true },
      { label: 'Help', items: undo },
    ];
    await el.updateComplete;
    const [file, , help] = [...(el.shadowRoot?.querySelectorAll<GhMenu>('gh-menu') ?? [])];
    if (!file || !help) throw new Error('expected three menus');
    triggerOf(file).focus();
    press(triggerOf(file), 'ArrowRight');
    expect(el.shadowRoot?.activeElement).toBe(help);
    press(triggerOf(help), 'ArrowLeft');
    expect(el.shadowRoot?.activeElement).toBe(file);
  });

  it('re-emits child selections as menu-select', async () => {
    const el = await mountBar();
    const handler = vi.fn();
    el.addEventListener('menu-select', handler);
    const firstMenu = el.shadowRoot?.querySelector('gh-menu');
    firstMenu?.dispatchEvent(
      new CustomEvent('select', { detail: 'open', bubbles: true, composed: true }),
    );
    await el.updateComplete;
    const detail = eventDetails<GhMenubarSelectDetail>(handler)[0];
    expect(detail).toEqual({ menu: 'File', value: 'open' });
  });

  // A mouse press reaches the menu's document listener before the click does,
  // so the press must not close the panel it landed in.
  it('selects an item picked with a mouse press and click', async () => {
    const el = await mountBar();
    const handler = vi.fn();
    el.addEventListener('menu-select', handler);
    const menu = await openFirstMenu(el);
    const item = menuitemNamed(menu, 'Open');
    item.dispatchEvent(pointerdown());
    await menu.updateComplete;
    expect(triggerOf(menu).getAttribute('aria-expanded')).toBe('true');
    item.click();
    await el.updateComplete;
    expect(eventDetails<GhMenubarSelectDetail>(handler)).toEqual([{ menu: 'File', value: 'open' }]);
  });

  it('closes an open menu on a pointerdown outside the menubar', async () => {
    const el = await mountBar();
    const menu = await openFirstMenu(el);
    document.body.dispatchEvent(pointerdown());
    await menu.updateComplete;
    expect(triggerOf(menu).getAttribute('aria-expanded')).toBe('false');
  });
});
