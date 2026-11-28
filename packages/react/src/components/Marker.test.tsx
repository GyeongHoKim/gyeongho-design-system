import { rectangle, setForcedSeed } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Marker } from './Marker.js';

/**
 * jsdom has no layout, so every element measures 0×0 and `getClientRects()` is
 * empty. Marker draws one highlight per line box of its inline `<mark>`, so the
 * tests fake those line boxes. `origin` is where the decorative `<svg>` sits.
 */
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

function rectList(rects: DOMRect[]): DOMRectList {
  return Object.assign([...rects], { item: (i: number) => rects[i] ?? null }) as DOMRectList;
}

function fakeLayout(lines: DOMRect[], origin: DOMRect): void {
  vi.spyOn(Element.prototype, 'getClientRects').mockImplementation(function (this: Element) {
    return rectList(this.tagName.toLowerCase() === 'mark' ? lines : []);
  });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return this.tagName.toLowerCase() === 'svg' ? origin : (lines[0] ?? rect(0, 0, 0, 0));
  });
}

/** The highlighter geometry gh-marker draws for one line box (outline included). */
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

function renderedPaths(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll('svg path')).map((p) => p.getAttribute('d') ?? '');
}

describe('Marker', () => {
  beforeEach(() => {
    setForcedSeed(SEED);
  });

  afterEach(() => {
    setForcedSeed(null);
    vi.restoreAllMocks();
  });

  it('highlights its text in a semantic <mark>', () => {
    render(<Marker>important</Marker>);
    const mark = screen.getByText('important').closest('mark');
    expect(mark).not.toBeNull();
  });

  it('paints a decorative sketch highlight', () => {
    fakeLayout([rect(10, 5, 100, 24)], rect(10, 5, 0, 0));
    const { container } = render(<Marker>x</Marker>);
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(renderedPaths(container).length).toBeGreaterThan(0);
  });

  it('draws highlighter strokes only — no sketched outline box', () => {
    fakeLayout([rect(10, 5, 100, 24)], rect(10, 5, 0, 0));
    const { container } = render(<Marker>x</Marker>);
    const expected = highlightFor(0, 0, 100, 24, SEED);
    const paths = renderedPaths(container);
    expect(paths).toEqual(expected.fillPaths);
    for (const outline of expected.strokePaths) {
      expect(paths).not.toContain(outline);
    }
  });

  it('stays inline and draws without the consumer setting display', () => {
    fakeLayout([rect(0, 0, 80, 20)], rect(0, 0, 0, 0));
    const { container } = render(<Marker>inline</Marker>);
    const mark = container.querySelector('mark');
    expect(mark).toHaveStyle({ display: 'inline' });
    expect(renderedPaths(container).length).toBeGreaterThan(0);
  });

  it('highlights every line box when the text wraps', () => {
    // The first fragment ends line one; the second starts at the paragraph's
    // left edge, left of the svg origin — so its x is negative.
    fakeLayout([rect(120, 0, 180, 24), rect(20, 30, 90, 24)], rect(120, 0, 0, 0));
    const { container } = render(<Marker>wraps across two lines</Marker>);
    const first = highlightFor(0, 0, 180, 24, SEED);
    const second = highlightFor(-100, 30, 90, 24, SEED + 1);
    expect(renderedPaths(container)).toEqual([...first.fillPaths, ...second.fillPaths]);
  });

  it('renders no highlight paths before it has a measured line box', () => {
    const { container } = render(<Marker>x</Marker>);
    expect(renderedPaths(container)).toEqual([]);
  });

  it('keeps the same geometry across re-renders (no shimmer)', () => {
    fakeLayout([rect(0, 0, 100, 24)], rect(0, 0, 0, 0));
    const { container, rerender } = render(<Marker variant="default">x</Marker>);
    const before = renderedPaths(container);
    rerender(<Marker variant="info">x</Marker>);
    expect(renderedPaths(container)).toEqual(before);
  });

  it('forwards arbitrary props to the mark element', () => {
    render(<Marker data-testid="m">x</Marker>);
    expect(screen.getByTestId('m').tagName.toLowerCase()).toBe('mark');
  });
});
