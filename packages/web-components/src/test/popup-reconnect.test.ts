import type { LitElement } from 'lit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhCombobox } from '../components/combobox.js';
import { GhContextMenu } from '../components/context-menu.js';
import { GhDatePicker } from '../components/date-picker.js';
import { GhMenu } from '../components/menu.js';
import { GhNavMenu } from '../components/nav-menu.js';
import { GhNavigationMenu } from '../components/navigation-menu.js';
import { GhPopover } from '../components/popover.js';
import { GhSelect } from '../components/select.js';
import { cleanup, mount, pointerDown, settle } from './fixture.js';

const OPTIONS = [
  { value: 'a', label: 'Apple' },
  { value: 'b', label: 'Banana' },
];

interface Popup {
  name: string;
  create(): Promise<LitElement>;
  open(el: LitElement): void;
  isOpen(el: LitElement): boolean;
  /** Whether opening anchors the panel with autoUpdate after the open render. */
  anchorsAfterRender: boolean;
}

function inShadow<T extends Element>(el: LitElement, selector: string): T {
  const found = el.shadowRoot?.querySelector<T>(selector);
  if (!found) {
    throw new Error(`nothing matches "${selector}" in the shadow root`);
  }
  return found;
}

function expandedBy(selector: string): (el: LitElement) => boolean {
  return (el) => inShadow(el, selector).getAttribute('aria-expanded') === 'true';
}

function clickOn(selector: string): (el: LitElement) => void {
  return (el) => inShadow<HTMLElement>(el, selector).click();
}

const POPUPS: Popup[] = [
  {
    name: 'gh-select',
    create: async () => {
      const el = await mount(new GhSelect());
      el.options = OPTIONS;
      return el;
    },
    open: clickOn('[role="combobox"]'),
    isOpen: expandedBy('[role="combobox"]'),
    anchorsAfterRender: false,
  },
  {
    name: 'gh-combobox',
    create: async () => {
      const el = await mount(new GhCombobox());
      el.options = OPTIONS;
      return el;
    },
    open: clickOn('[role="combobox"]'),
    isOpen: expandedBy('[role="combobox"]'),
    anchorsAfterRender: false,
  },
  {
    name: 'gh-date-picker',
    create: () => mount(new GhDatePicker()),
    open: clickOn('[aria-haspopup="dialog"]'),
    isOpen: expandedBy('[aria-haspopup="dialog"]'),
    anchorsAfterRender: true,
  },
  {
    name: 'gh-menu',
    create: async () => {
      const el = await mount(new GhMenu());
      el.label = 'Actions';
      el.items = OPTIONS;
      return el;
    },
    open: clickOn('[aria-haspopup="menu"]'),
    isOpen: expandedBy('[aria-haspopup="menu"]'),
    anchorsAfterRender: true,
  },
  {
    name: 'gh-navigation-menu',
    create: async () => {
      const el = await mount(new GhNavigationMenu());
      el.label = 'Primary';
      el.items = [{ label: 'Products', children: [{ label: 'Web', href: '/web' }] }];
      return el;
    },
    open: clickOn('[aria-expanded]'),
    isOpen: expandedBy('[aria-expanded]'),
    anchorsAfterRender: true,
  },
  {
    name: 'gh-nav-menu',
    create: async () => {
      const el = await mount(new GhNavMenu());
      el.label = 'Design';
      el.items = [{ href: '/foundations/', label: 'Foundations' }];
      return el;
    },
    open: clickOn('[aria-expanded]'),
    isOpen: expandedBy('[aria-expanded]'),
    anchorsAfterRender: true,
  },
  {
    name: 'gh-context-menu',
    create: async () => {
      const el = await mount(new GhContextMenu());
      el.items = OPTIONS;
      return el;
    },
    open: (el) =>
      el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 5, clientY: 5 })),
    // A context menu has no trigger to carry aria-expanded.
    isOpen: (el) => inShadow(el, '[role="menu"]').classList.contains('open'),
    anchorsAfterRender: false,
  },
  {
    name: 'gh-popover',
    create: async () => {
      const el = await mount(new GhPopover());
      el.label = 'Details';
      return el;
    },
    open: clickOn('[aria-haspopup="dialog"]'),
    isOpen: expandedBy('[aria-haspopup="dialog"]'),
    anchorsAfterRender: true,
  },
];

describe('popups moved in the document', () => {
  afterEach(cleanup);

  it.each(POPUPS)('$name comes back closed and still closes on an outside press', async (popup) => {
    const el = await popup.create();
    await el.updateComplete;
    popup.open(el);
    await settle(el);
    expect(popup.isOpen(el)).toBe(true);

    el.remove();
    document.body.append(el);
    await settle(el);
    expect(popup.isOpen(el)).toBe(false);

    popup.open(el);
    await settle(el);
    expect(popup.isOpen(el)).toBe(true);
    pointerDown(document.body);
    await settle(el);
    expect(popup.isOpen(el)).toBe(false);
  });

  it.each(POPUPS.filter((popup) => popup.anchorsAfterRender))(
    '$name does not start positioning when removed before the open render settles',
    async (popup) => {
      const el = await popup.create();
      await el.updateComplete;
      const add = vi.spyOn(window, 'addEventListener');
      popup.open(el);
      el.remove();
      await settle(el);
      const types = add.mock.calls.map(([type]) => type);
      add.mockRestore();
      expect(types).not.toContain('resize');
      expect(types).not.toContain('scroll');
    },
  );
});
