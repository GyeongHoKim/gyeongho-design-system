import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GhTab } from '../components/tab.js';
import { GhTabs } from '../components/tabs.js';
import { cleanup, mount } from './fixture.js';

const ITEMS = [
  { value: 'a', label: 'First', content: 'First panel' },
  { value: 'b', label: 'Second', content: 'Second panel' },
  { value: 'c', label: 'Third', content: 'Third panel' },
];

async function mountTabs(): Promise<GhTabs> {
  const el = await mount(new GhTabs());
  el.items = ITEMS;
  await el.updateComplete;
  // Wait for child gh-tab elements to render.
  await Promise.all(
    [...(el.shadowRoot?.querySelectorAll('gh-tab') ?? [])].map((t) => (t as GhTab).updateComplete),
  );
  return el;
}

describe('gh-tabs', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-tabs')).toBe(GhTabs);
  });

  it('renders a tablist and selects the first tab by default', async () => {
    const el = await mountTabs();
    expect(el.shadowRoot?.querySelector('[role="tablist"]')).not.toBeNull();
    const tabs = el.shadowRoot?.querySelectorAll('gh-tab');
    expect(tabs?.length).toBe(3);
    expect((tabs?.[0] as GhTab).selected).toBe(true);
  });

  it('shows only the active panel', async () => {
    const el = await mountTabs();
    const panels = el.shadowRoot?.querySelectorAll('[role="tabpanel"]');
    expect((panels?.[0] as HTMLElement).hasAttribute('hidden')).toBe(false);
    expect((panels?.[1] as HTMLElement).hasAttribute('hidden')).toBe(true);
  });

  it('dispatches value-change when a tab is selected', async () => {
    const el = await mountTabs();
    const handler = vi.fn();
    el.addEventListener('value-change', handler);
    (el.shadowRoot?.querySelectorAll('gh-tab')[1] as GhTab).click();
    expect(handler).toHaveBeenCalledTimes(1);
    expect((handler.mock.calls[0]?.[0] as CustomEvent<string>).detail).toBe('b');
  });

  it('moves selection with ArrowRight', async () => {
    const el = await mountTabs();
    const tablist = el.shadowRoot?.querySelector('.tablist');
    tablist?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await el.updateComplete;
    const tabs = el.shadowRoot?.querySelectorAll('gh-tab');
    expect((tabs?.[1] as GhTab).selected).toBe(true);
  });

  it('puts the tab semantics on the gh-tab host, in the same tree as its panel (GHD-106)', async () => {
    const el = await mountTabs();
    const root = el.shadowRoot as ShadowRoot;
    const tabs = [...root.querySelectorAll('gh-tab')] as GhTab[];
    for (const [i, tab] of tabs.entries()) {
      expect(tab.getAttribute('role')).toBe('tab');
      expect(tab.getAttribute('aria-selected')).toBe(i === 0 ? 'true' : 'false');
      expect(tab.tabIndex).toBe(i === 0 ? 0 : -1);
      // Both id references resolve inside gh-tabs' shadow root.
      const panel = root.getElementById(tab.getAttribute('aria-controls') ?? '');
      expect(panel?.getAttribute('role')).toBe('tabpanel');
      expect(root.getElementById(panel?.getAttribute('aria-labelledby') ?? '')).toBe(tab);
      // No second, nested tab inside the host's own shadow root.
      expect(tab.shadowRoot?.querySelector('[role="tab"], button')).toBeNull();
    }
  });

  it('activates a focused tab with Enter and Space', async () => {
    const el = await mountTabs();
    const tabs = [...(el.shadowRoot?.querySelectorAll('gh-tab') ?? [])] as GhTab[];
    const handler = vi.fn();
    el.addEventListener('value-change', handler);
    tabs[1]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    tabs[2]?.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    tabs[2]?.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
    expect(handler.mock.calls.map((c) => (c[0] as CustomEvent<string>).detail)).toEqual(['b', 'c']);
  });

  it('activates once per Space press, on release, like a native button', async () => {
    const el = await mountTabs();
    const tabs = [...(el.shadowRoot?.querySelectorAll('gh-tab') ?? [])] as GhTab[];
    const handler = vi.fn();
    el.addEventListener('value-change', handler);
    const down = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    tabs[2]?.dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    tabs[2]?.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, repeat: true }));
    expect(handler).not.toHaveBeenCalled();
    tabs[2]?.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('activates on Space release only the tab that received the press', async () => {
    const el = await mountTabs();
    const tabs = [...(el.shadowRoot?.querySelectorAll('gh-tab') ?? [])] as GhTab[];
    const handler = vi.fn();
    el.addEventListener('value-change', handler);
    // Space goes down on the first tab, focus moves on, Space comes up on the second.
    tabs[0]?.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    tabs[0]?.dispatchEvent(new FocusEvent('blur'));
    tabs[1]?.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
    expect(handler).not.toHaveBeenCalled();
    // The abandoned press on the first tab does not linger either.
    tabs[0]?.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
    expect(handler).not.toHaveBeenCalled();
  });

  it('drops a pending Space press when the tab is disabled or a held Space only repeats', async () => {
    const el = await mountTabs();
    const tabs = [...(el.shadowRoot?.querySelectorAll('gh-tab') ?? [])] as GhTab[];
    const handler = vi.fn();
    el.addEventListener('value-change', handler);
    const tab = tabs[1] as GhTab;
    // A held Space whose first press landed elsewhere only repeats here.
    tab.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, repeat: true }));
    tab.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
    expect(handler).not.toHaveBeenCalled();
    // A press, then the tab is disabled and re-enabled before the release.
    tab.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    tab.disabled = true;
    await tab.updateComplete;
    tab.disabled = false;
    await tab.updateComplete;
    tab.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
    expect(handler).not.toHaveBeenCalled();
  });

  it('drops a pending Space press when the tab is disconnected', async () => {
    const el = await mountTabs();
    const tab = el.shadowRoot?.querySelectorAll('gh-tab')[1] as GhTab;
    const parent = tab.parentNode as ParentNode & Node;
    const next = tab.nextSibling;
    const handler = vi.fn();
    tab.addEventListener('tab-select', handler);
    tab.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    tab.remove();
    parent.insertBefore(tab, next);
    tab.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
    expect(handler).not.toHaveBeenCalled();
  });

  it('does not activate on a key an ancestor canceled', async () => {
    const el = await mountTabs();
    const tabs = [...(el.shadowRoot?.querySelectorAll('gh-tab') ?? [])] as GhTab[];
    const handler = vi.fn();
    el.addEventListener('value-change', handler);
    const cancel = (event: Event) => event.preventDefault();
    el.shadowRoot?.addEventListener('keydown', cancel, { capture: true });
    tabs[1]?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
    );
    tabs[1]?.dispatchEvent(
      new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }),
    );
    el.shadowRoot?.removeEventListener('keydown', cancel, { capture: true });
    tabs[1]?.dispatchEvent(
      new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true }),
    );
    expect(handler).not.toHaveBeenCalled();
    // A canceled release drops the press as well.
    tabs[2]?.dispatchEvent(
      new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }),
    );
    el.shadowRoot?.addEventListener('keyup', cancel, { capture: true });
    tabs[2]?.dispatchEvent(
      new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true }),
    );
    el.shadowRoot?.removeEventListener('keyup', cancel, { capture: true });
    tabs[2]?.dispatchEvent(
      new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true }),
    );
    expect(handler).not.toHaveBeenCalled();
  });

  it('marks a disabled tab aria-disabled, unfocusable by Tab, and inert to clicks', async () => {
    const el = await mount(new GhTabs());
    el.items = [ITEMS[0], { ...ITEMS[1], disabled: true }, ITEMS[2]] as typeof ITEMS;
    await el.updateComplete;
    const tabs = [...(el.shadowRoot?.querySelectorAll('gh-tab') ?? [])] as GhTab[];
    await Promise.all(tabs.map((t) => t.updateComplete));
    const disabled = tabs[1] as GhTab;
    expect(disabled.getAttribute('aria-disabled')).toBe('true');
    expect(disabled.tabIndex).toBe(-1);
    // No tabindex at all: a negative tabindex would still take focus on click,
    // and GhTabs' arrow keys ignore a focused tab outside the enabled list.
    expect(disabled.hasAttribute('tabindex')).toBe(false);
    const handler = vi.fn();
    el.addEventListener('value-change', handler);
    disabled.click();
    expect(handler).not.toHaveBeenCalled();
  });

  it('focusTab() focuses the host', async () => {
    const el = await mountTabs();
    const tab = el.shadowRoot?.querySelectorAll('gh-tab')[0] as GhTab;
    tab.focusTab();
    expect(el.shadowRoot?.activeElement).toBe(tab);
  });
});
