import { rectangle, setForcedSeed } from '@ghds/sketch-core';
import { act, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderWithTheme } from '../test-utils.js';
import { lightTheme } from '../theme/theme.js';
import { Marker } from './Marker.js';

describe('Marker', () => {
  it('renders the highlighted text', () => {
    renderWithTheme(<Marker>important</Marker>);
    expect(screen.getByText('important')).toBeInTheDocument();
  });

  it('exposes a testID handle', () => {
    renderWithTheme(<Marker testID="mark">hi</Marker>);
    expect(screen.getByTestId('mark')).toBeInTheDocument();
  });

  it('renders every variant without error', () => {
    for (const variant of ['default', 'success', 'info', 'danger'] as const) {
      renderWithTheme(
        <Marker variant={variant} testID={`mark-${variant}`}>
          {variant}
        </Marker>,
      );
      expect(screen.getByTestId(`mark-${variant}`)).toBeInTheDocument();
    }
  });

  describe('highlighter look (GHD-85)', () => {
    const SEED = 4242;

    afterEach(() => {
      setForcedSeed(null);
    });

    /** Fire react-native-web's stored onLayout handler (jsdom never lays out). */
    function layout(testID: string, width: number, height: number) {
      act(() => {
        const node = screen.getByTestId(testID) as HTMLElement & {
          __reactLayoutHandler?: (e: unknown) => void;
        };
        node.__reactLayoutHandler?.({ nativeEvent: { layout: { x: 0, y: 0, width, height } } });
      });
    }

    it('draws highlighter strokes only — no sketched outline box', () => {
      setForcedSeed(SEED);
      const { container } = renderWithTheme(<Marker testID="mark">important</Marker>);
      layout('mark', 120, 32);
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
      layout('mark', 120, 32);
      const paths = Array.from(container.querySelectorAll('svg path'));
      expect(paths.length).toBeGreaterThan(0);
      for (const path of paths) {
        expect(path.getAttribute('fill')).toBe('none');
        expect(path.getAttribute('stroke')).not.toBe('none');
      }
    });
  });
});
