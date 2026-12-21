import type { LitElement } from 'lit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhContextMenu } from '../components/context-menu.js';
import { GhMenu, type GhMenuItem } from '../components/menu.js';
import { cleanup, eventDetails, mount, press, settle } from './fixture.js';

// gh-menu and gh-context-menu run the same panel code; only the way they open differs.

const ITEMS: GhMenuItem[] = [
  { value: 'copy', label: 'Copy' },
  { value: 'cut', label: 'Cut', disabled: true },
  { value: 'paste', label: 'Paste' },
  { value: 'delete', label: 'Delete', disabled: true },
];

interface MenuHarness {
  create(): LitElement & { items: GhMenuItem[] };
  open(el: LitElement): void;
  isOpen(el: LitElement): boolean;
}

const harnesses: [string, MenuHarness][] = [
  [
    'gh-menu',
    {
      create: () => Object.assign(new GhMenu(), { label: 'Edit' }),
      open: (el) => el.shadowRoot?.querySelector<HTMLButtonElement>('[aria-haspopup]')?.click(),
      isOpen: (el) =>
        el.shadowRoot?.querySelector('[aria-haspopup]')?.getAttribute('aria-expanded') === 'true',
    },
  ],
  [
    'gh-context-menu',
    {
      create: () => new GhContextMenu(),
      open: (el) =>
        el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 5, clientY: 5 })),
      // A context menu has no trigger to carry aria-expanded.
      isOpen: (el) =>
        el.shadowRoot?.querySelector('[role="menu"]')?.classList.contains('open') === true,
    },
  ],
];

function focusedItem(el: LitElement): HTMLElement | null {
  const active = el.shadowRoot?.activeElement;
  return active instanceof HTMLElement && active.getAttribute('role') === 'menuitem'
    ? active
    : null;
}

function focusedLabel(el: LitElement): string | undefined {
  return focusedItem(el)?.textContent?.trim();
}

function item(el: LitElement, label: string): HTMLElement {
  const items = el.shadowRoot?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [];
  const match = [...items].find((candidate) => candidate.textContent?.trim() === label);
  if (!match) {
    throw new Error(`no menuitem labelled "${label}"`);
  }
  return match;
}

/** Press a key on the focused item and wait for focus to follow the highlight. */
async function pressOnItem(el: LitElement, key: string): Promise<KeyboardEvent> {
  const event = press(focusedItem(el) ?? el, key);
  await settle(el);
  return event;
}

describe.each(harnesses)('%s menu panel', (_tag, harness) => {
  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  async function mountOpen(): Promise<ReturnType<MenuHarness['create']>> {
    const el = await mount(Object.assign(harness.create(), { items: ITEMS }));
    harness.open(el);
    await vi.waitFor(() => expect(focusedLabel(el)).toBe('Copy'));
    return el;
  }

  it('opens with focus on the first item', async () => {
    const el = await mountOpen();
    expect(harness.isOpen(el)).toBe(true);
  });

  it('ArrowDown and ArrowUp skip a disabled item and wrap', async () => {
    const el = await mountOpen();
    await pressOnItem(el, 'ArrowDown');
    expect(focusedLabel(el)).toBe('Paste');
    await pressOnItem(el, 'ArrowDown');
    expect(focusedLabel(el)).toBe('Copy');
    await pressOnItem(el, 'ArrowUp');
    expect(focusedLabel(el)).toBe('Paste');
    await pressOnItem(el, 'ArrowUp');
    expect(focusedLabel(el)).toBe('Copy');
  });

  it.each([
    ['ArrowDown', 'Paste'],
    ['ArrowUp', 'Delete'],
  ])('%s from an item that became disabled lands on %s', async (key, expected) => {
    const el = await mountOpen();
    el.items = [
      { value: 'copy', label: 'Copy', disabled: true },
      { value: 'cut', label: 'Cut', disabled: true },
      { value: 'paste', label: 'Paste' },
      { value: 'select-all', label: 'Select all' },
      { value: 'delete', label: 'Delete' },
    ];
    await el.updateComplete;
    await pressOnItem(el, key);
    expect(focusedLabel(el)).toBe(expected);
  });

  it('End and Home jump to the last and first enabled items', async () => {
    const el = await mountOpen();
    const end = await pressOnItem(el, 'End');
    expect(end.defaultPrevented).toBe(true);
    expect(focusedLabel(el)).toBe('Paste');
    await pressOnItem(el, 'Home');
    expect(focusedLabel(el)).toBe('Copy');
  });

  it.each(['Enter', ' '])('"%s" selects the focused item and closes', async (key) => {
    const el = await mountOpen();
    const select = vi.fn();
    el.addEventListener('select', select);
    await pressOnItem(el, 'ArrowDown');
    const event = await pressOnItem(el, key);
    expect(event.defaultPrevented).toBe(true);
    expect(eventDetails<string>(select)).toEqual(['paste']);
    expect(harness.isOpen(el)).toBe(false);
  });

  it('ignores a click on a disabled item', async () => {
    const el = await mountOpen();
    const select = vi.fn();
    el.addEventListener('select', select);
    item(el, 'Cut').click();
    await el.updateComplete;
    expect(select).not.toHaveBeenCalled();
    expect(harness.isOpen(el)).toBe(true);
  });

  it('closes on Escape', async () => {
    const el = await mountOpen();
    const event = await pressOnItem(el, 'Escape');
    expect(event.defaultPrevented).toBe(true);
    expect(harness.isOpen(el)).toBe(false);
  });

  it('closes on a pointerdown outside', async () => {
    const el = await mountOpen();
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));
    await el.updateComplete;
    expect(harness.isOpen(el)).toBe(false);
  });

  it('removes its document listener when disconnected', async () => {
    const add = vi.spyOn(document, 'addEventListener');
    const el = await mountOpen();
    const listener = add.mock.calls.find(([type]) => type === 'pointerdown')?.[1];
    expect(listener).toBeTypeOf('function');
    const remove = vi.spyOn(document, 'removeEventListener');
    el.remove();
    expect(remove).toHaveBeenCalledWith('pointerdown', listener);
  });
});
