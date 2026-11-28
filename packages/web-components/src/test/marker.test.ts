import { rectangle } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { afterEach, describe, expect, it } from 'vitest';
import { GhMarker } from '../components/marker.js';
import { cleanup, mount, setSize } from './fixture.js';

describe('gh-marker', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-marker')).toBe(GhMarker);
  });

  it('wraps slotted text in a semantic mark', async () => {
    const el = await mount(new GhMarker());
    el.textContent = 'highlight me';
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('mark slot')).not.toBeNull();
    expect(el.textContent).toContain('highlight me');
  });

  it('defaults to the default variant and reflects it', async () => {
    const el = await mount(new GhMarker());
    expect(el.variant).toBe('default');
    el.variant = 'danger';
    await el.updateComplete;
    expect(el.getAttribute('variant')).toBe('danger');
  });

  it('paints a hachure fill with no outline box once measured', async () => {
    const el = await mount(new GhMarker());
    await setSize(el, 120, 24);
    expect(el.shadowRoot?.querySelectorAll('path.sketch-fill').length ?? 0).toBeGreaterThan(0);
    // "no hard box" — the outline strokes are stripped.
    expect(el.shadowRoot?.querySelectorAll('path.sketch-stroke').length ?? 0).toBe(0);
  });
});

describe('gh-marker line boxes (GHD-85)', () => {
  afterEach(cleanup);

  const SEED = 4242;

  function rect(left: number, top: number, width: number, height: number): DOMRect {
    return {
      x: left,
      y: top,
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
      toJSON: () => ({}),
    } as DOMRect;
  }

  function highlightFor(x: number, y: number, width: number, height: number, seed: number) {
    return rectangle(x, y, width, height, {
      seed,
      roughness: tokens.comp.marker.sketch.roughness,
      bowing: tokens.comp.marker.sketch.bowing,
      fillStyle: 'hachure',
      hachureGap: tokens.sys.sketch.hachureGap,
      hachureAngle: tokens.sys.sketch.hachureAngle,
    });
  }

  /** Fake the inline host's line boxes and the svg origin, then re-measure. */
  async function layOut(el: GhMarker, lines: DOMRect[], origin: DOMRect): Promise<void> {
    el.getClientRects = () =>
      Object.assign([...lines], { item: (i: number) => lines[i] ?? null }) as DOMRectList;
    el.getBoundingClientRect = () => lines[0] ?? rect(0, 0, 0, 0);
    const svg = el.shadowRoot?.querySelector('svg');
    if (svg) svg.getBoundingClientRect = () => origin;
    el.measure();
    await el.updateComplete;
  }

  function fillPaths(el: GhMarker): string[] {
    return Array.from(el.shadowRoot?.querySelectorAll('path.sketch-fill') ?? []).map(
      (p) => p.getAttribute('d') ?? '',
    );
  }

  it('draws one outline-free hachure fill per line box', async () => {
    const el = new GhMarker();
    el.seed = SEED;
    await mount(el);
    await layOut(el, [rect(10, 5, 100, 24)], rect(10, 5, 0, 0));
    const expected = highlightFor(0, 0, 100, 24, SEED);
    expect(fillPaths(el)).toEqual(expected.fillPaths);
    expect(el.shadowRoot?.querySelectorAll('path.sketch-stroke').length ?? 0).toBe(0);
  });

  it('highlights every line when the text wraps', async () => {
    const el = new GhMarker();
    el.seed = SEED;
    await mount(el);
    // Line two starts at the paragraph edge, left of the svg origin.
    await layOut(el, [rect(120, 0, 180, 24), rect(20, 30, 90, 24)], rect(120, 0, 0, 0));
    const first = highlightFor(0, 0, 180, 24, SEED);
    const second = highlightFor(-100, 30, 90, 24, SEED + 1);
    expect(fillPaths(el)).toEqual([...first.fillPaths, ...second.fillPaths]);
  });
});
