import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  darkTheme,
  fireLayout,
  lightTheme,
  outlineStrokes,
  renderWithTheme,
} from '../test-utils.js';
import { Separator } from './Separator.js';

/** How far the drawn line reaches along each axis, from its path coordinates. */
function lineSpan(testID: string): { x: number; y: number } {
  const coordinates = Array.from(screen.getByTestId(testID).querySelectorAll('path')).flatMap(
    (path) => (path.getAttribute('d')?.match(/-?\d+(\.\d+)?/g) ?? []).map(Number),
  );
  const xs = coordinates.filter((_, index) => index % 2 === 0);
  const ys = coordinates.filter((_, index) => index % 2 === 1);
  return {
    x: Math.max(...xs) - Math.min(...xs),
    y: Math.max(...ys) - Math.min(...ys),
  };
}

describe('Separator', () => {
  it('draws a horizontal line across its width by default', () => {
    renderWithTheme(<Separator testID="sep" />);
    fireLayout('sep', { width: 200, height: 2 });
    const span = lineSpan('sep');
    expect(span.x).toBeGreaterThan(150);
    expect(span.y).toBeLessThan(10);
  });

  it('draws a vertical line down its height', () => {
    renderWithTheme(<Separator orientation="vertical" testID="sep" />);
    fireLayout('sep', { width: 2, height: 120 });
    const span = lineSpan('sep');
    expect(span.y).toBeGreaterThan(90);
    expect(span.x).toBeLessThan(10);
  });

  it('draws nothing before it has a size', () => {
    renderWithTheme(<Separator testID="sep" />);
    expect(outlineStrokes('sep')).toEqual([]);
  });

  it('is exposed as a horizontal separator by default', () => {
    renderWithTheme(<Separator />);
    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'horizontal');
  });

  it('reports a vertical orientation', () => {
    renderWithTheme(<Separator orientation="vertical" />);
    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'vertical');
  });

  it('hides a decorative separator from assistive tech', () => {
    renderWithTheme(<Separator decorative testID="sep" />);
    expect(screen.queryByRole('separator', { hidden: true })).toBeNull();
    expect(screen.getByTestId('sep')).toHaveAttribute('aria-hidden', 'true');
  });

  describe.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ])('in the %s theme', (_name, theme) => {
    it('strokes the line in the separator colour', () => {
      renderWithTheme(<Separator testID="sep" />, theme);
      fireLayout('sep', { width: 200, height: 2 });
      const strokes = outlineStrokes('sep');
      expect(strokes.length).toBeGreaterThan(0);
      expect(new Set(strokes)).toEqual(new Set([theme.colors.separatorColor]));
    });
  });
});
