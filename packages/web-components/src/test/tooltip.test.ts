import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GhTooltip } from '../components/tooltip.js';
import { cleanup, mount } from './fixture.js';

async function mountTooltip(): Promise<GhTooltip> {
  const el = new GhTooltip();
  el.content = 'More info';
  const btn = document.createElement('button');
  btn.textContent = 'Help';
  el.append(btn);
  await mount(el);
  await el.updateComplete;
  return el;
}

describe('gh-tooltip', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-tooltip')).toBe(GhTooltip);
  });

  it('renders a role=tooltip bubble with the content', async () => {
    const el = await mountTooltip();
    const bubble = el.shadowRoot?.querySelector('[role="tooltip"]');
    expect(bubble?.textContent).toContain('More info');
  });

  it('reveals on focus and links the trigger via aria-describedby', async () => {
    const el = await mountTooltip();
    el.dispatchEvent(new FocusEvent('focusin'));
    await el.updateComplete;
    expect(el.hasAttribute('open')).toBe(true);
    const trigger = el.querySelector('button');
    const bubbleId = el.shadowRoot?.querySelector('[role="tooltip"]')?.id;
    expect(trigger?.getAttribute('aria-describedby')).toBe(bubbleId);
  });

  it('dismisses on Escape', async () => {
    const el = await mountTooltip();
    el.dispatchEvent(new FocusEvent('focusin'));
    await el.updateComplete;
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await el.updateComplete;
    expect(el.hasAttribute('open')).toBe(false);
  });

  it('stays open on mouseleave while the trigger has focus', async () => {
    const el = await mountTooltip();
    el.dispatchEvent(new FocusEvent('focusin'));
    el.dispatchEvent(new MouseEvent('mouseleave'));
    await el.updateComplete;
    expect(el.open).toBe(true);
  });

  it('closes on blur and unlinks the trigger', async () => {
    const el = await mountTooltip();
    el.dispatchEvent(new FocusEvent('focusin'));
    await el.updateComplete;
    expect(el.open).toBe(true);
    el.dispatchEvent(new FocusEvent('focusout'));
    await el.updateComplete;
    expect(el.open).toBe(false);
    expect(el.querySelector('button')?.hasAttribute('aria-describedby')).toBe(false);
  });

  it("keeps the trigger's own aria-describedby", async () => {
    const el = await mountTooltip();
    const trigger = el.querySelector('button') as HTMLButtonElement;
    trigger.setAttribute('aria-describedby', 'help-text');
    el.dispatchEvent(new FocusEvent('focusin'));
    await el.updateComplete;
    expect(el.open).toBe(true);
    expect(trigger.getAttribute('aria-describedby')).toBe('help-text');
    el.dispatchEvent(new FocusEvent('focusout'));
    await el.updateComplete;
    expect(trigger.getAttribute('aria-describedby')).toBe('help-text');
  });

  it('unlinks the trigger when removed while open', async () => {
    const el = await mountTooltip();
    el.dispatchEvent(new FocusEvent('focusin'));
    await el.updateComplete;
    el.remove();
    expect(el.querySelector('button')?.hasAttribute('aria-describedby')).toBe(false);
  });

  describe('hover', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('opens only after the delay', async () => {
      const el = await mountTooltip();
      el.delay = 200;
      el.dispatchEvent(new MouseEvent('mouseenter'));
      vi.advanceTimersByTime(199);
      await el.updateComplete;
      expect(el.open).toBe(false);
      vi.advanceTimersByTime(1);
      await el.updateComplete;
      expect(el.open).toBe(true);
    });

    it('does not open when the pointer leaves before the delay', async () => {
      const el = await mountTooltip();
      el.delay = 200;
      el.dispatchEvent(new MouseEvent('mouseenter'));
      el.dispatchEvent(new MouseEvent('mouseleave'));
      vi.advanceTimersByTime(200);
      await el.updateComplete;
      expect(el.open).toBe(false);
    });

    it('cancels a pending reveal on Escape', async () => {
      const el = await mountTooltip();
      el.delay = 200;
      el.dispatchEvent(new MouseEvent('mouseenter'));
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      vi.advanceTimersByTime(200);
      await el.updateComplete;
      expect(el.open).toBe(false);
    });

    it('does not open after it is removed mid-delay', async () => {
      const el = await mountTooltip();
      el.delay = 200;
      el.dispatchEvent(new MouseEvent('mouseenter'));
      el.remove();
      vi.advanceTimersByTime(200);
      await el.updateComplete;
      expect(el.open).toBe(false);
    });
  });
});
