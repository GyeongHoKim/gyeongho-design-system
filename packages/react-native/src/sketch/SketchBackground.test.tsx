import { rectangle, roundedRectangle } from '@ghds/sketch-core';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SketchBackground } from './SketchBackground.js';

const SIZE = { width: 120, height: 48 };
const drawable = rectangle(2, 2, 116, 44, {
  roughness: 1.4,
  bowing: 2,
  seed: 7,
  fillStyle: 'hachure',
  hachureGap: 8,
  hachureAngle: -41,
});

describe('SketchBackground', () => {
  it('renders nothing before measurement', () => {
    const { container } = render(
      <SketchBackground
        drawable={null}
        size={{ width: 0, height: 0 }}
        strokeColor="#000"
        strokeWidth={2}
      />,
    );
    expect(container.querySelector('svg')).toBeNull();
  });

  it('renders one <path> per stroke path in the IR', () => {
    const { container } = render(
      <SketchBackground drawable={drawable} size={SIZE} strokeColor="#111" strokeWidth={2} />,
    );
    expect(container.querySelector('svg')).not.toBeNull();
    const paths = container.querySelectorAll('path');
    // Outline only (no fillColor passed) ⇒ exactly the stroke paths.
    expect(paths.length).toBe(drawable.strokePaths.length);
  });

  it('adds fill paths when a fill color is supplied', () => {
    const { container } = render(
      <SketchBackground
        drawable={drawable}
        size={SIZE}
        strokeColor="#111"
        fillColor="#abc"
        strokeWidth={2}
      />,
    );
    const paths = container.querySelectorAll('path');
    expect(paths.length).toBe(drawable.strokePaths.length + drawable.fillPaths.length);
  });

  // sketch-core's `solid` fill emits closed rings meant to be painted, like the
  // React adapter does (GHD-96). Stroking them draws only a coloured outline.
  it('paints fill paths as filled regions by default', () => {
    const solid = rectangle(2, 2, 116, 44, {
      roughness: 1.4,
      bowing: 2,
      seed: 7,
      fillStyle: 'solid',
    });
    const { container } = render(
      <SketchBackground
        drawable={solid}
        size={SIZE}
        strokeColor="#111"
        fillColor="#abc"
        strokeWidth={2}
      />,
    );
    const fills = [...container.querySelectorAll('path')].filter((p) =>
      solid.fillPaths.includes(p.getAttribute('d') ?? ''),
    );
    expect(fills.length).toBe(solid.fillPaths.length);
    for (const path of fills) {
      expect(path.getAttribute('fill')).toBe('#abc');
      expect(path.getAttribute('fill-rule')).toBe('evenodd');
      expect(path.getAttribute('stroke')).toBe('none');
    }
  });

  it('strokes fill paths as lines when fillRendering is "stroke"', () => {
    const { container } = render(
      <SketchBackground
        drawable={drawable}
        size={SIZE}
        strokeColor="#111"
        fillColor="#abc"
        fillRendering="stroke"
        strokeWidth={2}
      />,
    );
    const fills = [...container.querySelectorAll('path')].filter((p) =>
      drawable.fillPaths.includes(p.getAttribute('d') ?? ''),
    );
    expect(fills.length).toBe(drawable.fillPaths.length);
    for (const path of fills) {
      expect(path.getAttribute('fill')).toBe('none');
      expect(path.getAttribute('stroke')).toBe('#abc');
    }
  });

  // Rounded outlines can repeat a `d` string (a zero-length closing segment), so
  // keys must not be derived from `d`: duplicate keys make React leave stale
  // <path> nodes behind when the outline is regenerated on resize.
  it('does not accumulate stale paths when a rounded outline with repeated segments is resized', () => {
    const opts = { roughness: 1.4, bowing: 2, seed: 1, elevation: 4 };
    const first = roundedRectangle(2, 2, 196, 116, 8, opts);
    const second = roundedRectangle(2, 2, 216, 126, 8, opts);
    // Precondition: the geometry really repeats a segment.
    expect(new Set(first.strokePaths).size).toBeLessThan(first.strokePaths.length);

    const { container, rerender } = render(
      <SketchBackground
        drawable={first}
        size={{ width: 200, height: 120 }}
        strokeColor="#111"
        shadowColor="#222"
        strokeWidth={2}
      />,
    );
    rerender(
      <SketchBackground
        drawable={second}
        size={{ width: 220, height: 130 }}
        strokeColor="#111"
        shadowColor="#222"
        strokeWidth={2}
      />,
    );
    const paths = container.querySelectorAll('path');
    expect(paths.length).toBe(second.strokePaths.length + (second.shadowPaths?.length ?? 0));
    expect(Array.from(paths, (p) => p.getAttribute('d'))).toEqual([
      ...(second.shadowPaths ?? []),
      ...second.strokePaths,
    ]);
  });
});
