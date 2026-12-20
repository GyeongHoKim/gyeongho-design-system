import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GhToast } from '../components/toast.js';
import { cssTextOf, declares } from './css-rules.js';
import { cleanup, mount } from './fixture.js';
import { internalsOf } from './internals.js';

describe('gh-toast', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it('registers as a custom element', () => {
    expect(customElements.get('gh-toast')).toBe(GhToast);
  });

  it('caps its width at the --comp-toast-maxWidth token', () => {
    const css = cssTextOf(GhToast.styles);
    expect(declares(css, '.toast', 'max-width', '--comp-toast-maxWidth')).toBe(true);
  });

  it('exposes a status role (alert for danger)', async () => {
    const el = await mount(new GhToast());
    el.variant = 'danger';
    await el.updateComplete;
    expect(internalsOf(el).role).toBe('alert');
  });

  it('auto-dismisses after the duration', async () => {
    const el = await mount(new GhToast());
    const handler = vi.fn();
    el.addEventListener('close', handler);
    el.duration = 4000;
    el.open = true;
    await el.updateComplete;
    expect(handler).not.toHaveBeenCalled();
    vi.advanceTimersByTime(4000);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('auto-dismisses after 5 seconds by default', async () => {
    const el = await mount(new GhToast());
    const handler = vi.fn();
    el.addEventListener('close', handler);
    el.open = true;
    await el.updateComplete;
    vi.advanceTimersByTime(4999);
    expect(handler).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('does not auto-dismiss when duration is 0', async () => {
    const el = await mount(new GhToast());
    const handler = vi.fn();
    el.addEventListener('close', handler);
    el.duration = 0;
    el.open = true;
    await el.updateComplete;
    vi.advanceTimersByTime(60000);
    expect(handler).not.toHaveBeenCalled();
  });

  it('renders in normal flow as a per-item visual (not viewport-fixed)', async () => {
    const el = await mount(new GhToast());
    el.open = true;
    await el.updateComplete;
    const toast = el.shadowRoot?.querySelector('.toast') as HTMLElement;
    // The item positions relatively so a gh-toaster can stack it; it must not
    // pin itself to the viewport any more.
    expect(toast.style.position).not.toBe('fixed');
  });
});
