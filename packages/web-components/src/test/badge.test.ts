import { roundedRectangle } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhBadge } from '../components/badge.js';
import { cleanup, mount, setSize } from './fixture.js';

describe('gh-badge', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-badge')).toBe(GhBadge);
  });

  it('renders slotted content inside the pill', async () => {
    const el = await mount(new GhBadge());
    el.textContent = 'New';
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('.label slot')).not.toBeNull();
    expect(el.textContent).toContain('New');
  });

  it('defaults to the neutral variant', async () => {
    const el = await mount(new GhBadge());
    expect(el.variant).toBe('neutral');
  });

  it('reflects the variant attribute', async () => {
    const el = await mount(new GhBadge());
    el.variant = 'danger';
    await el.updateComplete;
    expect(el.getAttribute('variant')).toBe('danger');
  });

  it('draws a sketch outline once measured', async () => {
    const el = await mount(new GhBadge());
    await setSize(el, 60, 24);
    expect(el.shadowRoot?.querySelectorAll('path.sketch-stroke').length).toBeGreaterThan(0);
  });

  // GHD-89: a host sized wider than its content must not stretch the outline.
  it('sizes the outline to the painted pill, not a wider host', async () => {
    const el = await mount(new GhBadge());
    el.seed = 7;
    el.getBoundingClientRect = () => ({ width: 240, height: 24 }) as DOMRect;
    const pill = el.shadowRoot?.querySelector('.badge') as HTMLElement;
    pill.getBoundingClientRect = () => ({ width: 60, height: 24 }) as DOMRect;
    el.measure();
    await el.updateComplete;
    const viewBox = el.shadowRoot?.querySelector('svg.sketch')?.getAttribute('viewBox');
    expect(viewBox).toBe('0 0 60 24');
  });

  it('watches the pill for size changes the host does not see', async () => {
    const observe = vi.spyOn(ResizeObserver.prototype, 'observe');
    try {
      const el = await mount(new GhBadge());
      const pill = el.shadowRoot?.querySelector('.badge');
      // Its border box, which measure() reads: a padding change alone resizes it.
      expect(observe).toHaveBeenCalledWith(pill, { box: 'border-box' });
    } finally {
      observe.mockRestore();
    }
  });

  it('measures the host before it is connected', () => {
    const el = new GhBadge();
    expect(() => el.measure()).not.toThrow();
  });

  it('draws a pill outline that follows comp.badge.radius', async () => {
    const el = await mount(new GhBadge());
    el.seed = 7;
    await setSize(el, 60, 24);
    const expected = roundedRectangle(0, 0, 60, 24, Number.parseFloat(tokens.comp.badge.radius), {
      roughness: tokens.comp.badge.sketch.roughness,
      bowing: tokens.comp.badge.sketch.bowing,
      fillStyle: 'solid',
      seed: 7,
    });
    const ds = [...(el.shadowRoot?.querySelectorAll('path.sketch-stroke') ?? [])].map((p) =>
      p.getAttribute('d'),
    );
    expect(ds).toEqual(expected.strokePaths);
  });

  it('exposes an ARIA status role only when labelled', async () => {
    const el = await mount(new GhBadge());
    await el.updateComplete;
    // biome-ignore lint/suspicious/noExplicitAny: reading ElementInternals in test
    expect((el as any).internals.role).toBeNull();
    el.label = '3 unread';
    await el.updateComplete;
    // biome-ignore lint/suspicious/noExplicitAny: reading ElementInternals in test
    expect((el as any).internals.role).toBe('status');
  });
});
