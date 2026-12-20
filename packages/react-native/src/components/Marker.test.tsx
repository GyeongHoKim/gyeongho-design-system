import { rectangle, setForcedSeed } from '@ghds/sketch-core';
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { fireLayout, lightTheme, outlineStrokes, renderWithTheme } from '../test-utils.js';
import { Marker } from './Marker.js';

describe('Marker', () => {
  it('renders the highlighted text', () => {
    renderWithTheme(<Marker>important</Marker>);
    expect(screen.getByText('important')).toBeInTheDocument();
  });

  it.each([
    ['default', lightTheme.colors.markerColorDefault],
    ['success', lightTheme.colors.markerColorSuccess],
    ['info', lightTheme.colors.markerColorInfo],
    ['danger', lightTheme.colors.markerColorDanger],
  ] as const)('highlights the %s variant in its marker colour', (variant, color) => {
    renderWithTheme(
      <Marker variant={variant} testID="mark">
        {variant}
      </Marker>,
    );
    fireLayout('mark', { width: 120, height: 32 });
    expect(new Set(outlineStrokes('mark'))).toEqual(new Set([color]));
  });

  describe('highlighter look (GHD-85)', () => {
    const SEED = 4242;

    afterEach(() => {
      setForcedSeed(null);
    });

    it('draws highlighter strokes only — no sketched outline box', () => {
      setForcedSeed(SEED);
      const { container } = renderWithTheme(<Marker testID="mark">important</Marker>);
      fireLayout('mark', { width: 120, height: 32 });
      const inset = lightTheme.borderWidths.thick;
      const expected = rectangle(inset, inset, 120 - inset * 2, 32 - inset * 2, {
        seed: SEED,
        roughness: lightTheme.markerSketch.roughness,
        bowing: lightTheme.markerSketch.bowing,
        fillStyle: 'hachure',
        hachureGap: lightTheme.sketch.hachureGap,
        hachureAngle: lightTheme.sketch.hachureAngle,
      });
      const paths = Array.from(container.querySelectorAll('svg path')).map(
        (p) => p.getAttribute('d') ?? '',
      );
      expect(paths.length).toBeGreaterThan(0);
      expect(paths).toEqual(expected.fillPaths);
      for (const outline of expected.strokePaths) {
        expect(paths).not.toContain(outline);
      }
    });

    // Hachure is open line segments: painting them as filled regions instead
    // of strokes would draw blobs, not highlighter strokes (GHD-96).
    it('strokes its hachure lines instead of filling them', () => {
      const { container } = renderWithTheme(<Marker testID="mark">important</Marker>);
      fireLayout('mark', { width: 120, height: 32 });
      const paths = Array.from(container.querySelectorAll('svg path'));
      expect(paths.length).toBeGreaterThan(0);
      for (const path of paths) {
        expect(path.getAttribute('fill')).toBe('none');
        expect(path.getAttribute('stroke')).not.toBe('none');
      }
    });
  });
});
