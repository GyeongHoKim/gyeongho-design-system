import { screen } from '@testing-library/react';
import type { ComponentType } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  darkTheme,
  fireLayout,
  lightTheme,
  outlineStrokes,
  renderWithTheme,
} from '../test-utils.js';
import { Separator } from './Separator.js';

// react-native-web drops the native-only props that hide a decorative
// separator from VoiceOver and TalkBack, so mirror them to data-* attributes.
vi.mock('react-native', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-native')>();
  const { createElement, forwardRef } = await import('react');
  const RealView = actual.View as unknown as ComponentType<Record<string, unknown>>;
  const View = forwardRef<unknown, Record<string, unknown>>(function View(props, ref) {
    const { accessibilityElementsHidden, importantForAccessibility, dataSet } = props;
    return createElement(RealView, {
      ...props,
      ref,
      dataSet: { ...(dataSet as object), accessibilityElementsHidden, importantForAccessibility },
    });
  });
  return { ...actual, View };
});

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

  it('hides a decorative separator from assistive tech', () => {
    renderWithTheme(<Separator decorative testID="sep" />);
    const separator = screen.getByTestId('sep');
    expect(separator).toHaveAttribute('data-accessibility-elements-hidden', 'true');
    expect(separator).toHaveAttribute('data-important-for-accessibility', 'no-hide-descendants');
  });

  it('leaves a non-decorative separator to assistive tech', () => {
    renderWithTheme(<Separator decorative={false} testID="sep" />);
    const separator = screen.getByTestId('sep');
    expect(separator).not.toHaveAttribute('data-accessibility-elements-hidden', 'true');
    expect(separator).not.toHaveAttribute(
      'data-important-for-accessibility',
      'no-hide-descendants',
    );
  });

  describe.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ])('in the %s theme', (_name, theme) => {
    it('strokes the line in the separator colour', () => {
      renderWithTheme(<Separator decorative={false} testID="sep" />, theme);
      fireLayout('sep', { width: 200, height: 2 });
      const strokes = outlineStrokes('sep');
      expect(strokes.length).toBeGreaterThan(0);
      expect(new Set(strokes)).toEqual(new Set([theme.colors.separatorColor]));
    });
  });
});
