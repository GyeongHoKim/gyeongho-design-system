import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GhHoverCard } from '../components/hover-card.js';
import { cssTextOf, declares } from './css-rules.js';
import { cleanup, mount } from './fixture.js';

describe('gh-hover-card', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it('registers as a custom element', () => {
    expect(customElements.get('gh-hover-card')).toBe(GhHoverCard);
  });

  it('reveals after the hover delay', async () => {
    const el = await mount(new GhHoverCard());
    el.delay = 200;
    el.dispatchEvent(new MouseEvent('mouseenter'));
    expect(el.open).toBe(false);
    vi.advanceTimersByTime(200);
    await el.updateComplete;
    expect(el.open).toBe(true);
  });

  it('reveals immediately on focus and links aria-describedby', async () => {
    const el = await mount(new GhHoverCard());
    el.dispatchEvent(new FocusEvent('focusin'));
    await el.updateComplete;
    expect(el.open).toBe(true);
    const trigger = el.shadowRoot?.querySelector('.trigger');
    expect(trigger?.getAttribute('aria-describedby')).toBeTruthy();
  });

  it('dismisses on Escape', async () => {
    const el = await mount(new GhHoverCard());
    el.dispatchEvent(new FocusEvent('focusin'));
    await el.updateComplete;
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await el.updateComplete;
    expect(el.open).toBe(false);
  });

  it('does not reveal when the pointer leaves before the delay', async () => {
    const el = await mount(new GhHoverCard());
    el.delay = 200;
    el.dispatchEvent(new MouseEvent('mouseenter'));
    el.dispatchEvent(new MouseEvent('mouseleave'));
    vi.advanceTimersByTime(200);
    await el.updateComplete;
    expect(el.open).toBe(false);
  });

  it('does not reveal after it is removed mid-delay', async () => {
    const el = await mount(new GhHoverCard());
    el.delay = 200;
    el.dispatchEvent(new MouseEvent('mouseenter'));
    el.remove();
    vi.advanceTimersByTime(200);
    await el.updateComplete;
    expect(el.open).toBe(false);
  });

  it('stays open on mouseleave while the trigger has focus', async () => {
    const el = await mount(new GhHoverCard());
    el.dispatchEvent(new FocusEvent('focusin'));
    el.dispatchEvent(new MouseEvent('mouseleave'));
    await el.updateComplete;
    expect(el.open).toBe(true);
  });

  it('closes on blur and unlinks the trigger', async () => {
    const el = await mount(new GhHoverCard());
    el.dispatchEvent(new FocusEvent('focusin'));
    await el.updateComplete;
    el.dispatchEvent(new FocusEvent('focusout'));
    await el.updateComplete;
    expect(el.open).toBe(false);
    expect(el.shadowRoot?.querySelector('[aria-describedby]')).toBeNull();
  });

  it('cancels a pending hover reveal on Escape', async () => {
    const el = await mount(new GhHoverCard());
    el.delay = 200;
    el.dispatchEvent(new MouseEvent('mouseenter'));
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    vi.advanceTimersByTime(200);
    await el.updateComplete;
    expect(el.open).toBe(false);
  });

  it('sizes the panel from the --sys-overlay-minWidth-lg token', () => {
    const css = cssTextOf(GhHoverCard.styles);
    expect(declares(css, '.panel', 'min-width', '--sys-overlay-minWidth-lg')).toBe(true);
    expect(css).not.toMatch(/min-width:\s*\d/);
  });
});
