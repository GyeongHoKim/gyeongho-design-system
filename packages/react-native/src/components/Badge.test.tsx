import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { UseSketchParams } from '../sketch/useSketch.js';
import {
  cssColor,
  fireLayout,
  lightTheme,
  outlineStrokes,
  renderWithTheme,
  textColorOf,
} from '../test-utils.js';
import { Badge } from './Badge.js';

// jsdom never fires `onLayout`, so no path is drawn; record what Badge asks
// useSketch for instead.
const calls = vi.hoisted(() => [] as UseSketchParams[]);
vi.mock('../sketch/useSketch.js', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../sketch/useSketch.js')>();
  return {
    ...mod,
    useSketch: (params: UseSketchParams) => {
      calls.push(params);
      return mod.useSketch(params);
    },
  };
});

// Surface the native-only accessibility props, which react-native-web drops (GHD-87).
vi.mock('../theme/primitives.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../theme/primitives.js')>()),
  Box: (await import('../test/native-a11y.js')).NativeA11yBox,
}));

describe('Badge', () => {
  it('passes the pill radius token to useSketch', () => {
    renderWithTheme(<Badge>New</Badge>);
    expect(calls.at(-1)?.radius).toBe(lightTheme.borderRadii.pill);
  });

  it('renders its label', () => {
    renderWithTheme(<Badge>New</Badge>);
    expect(screen.getByText('New')).toBeInTheDocument();
  });

  const { colors } = lightTheme;
  it.each([
    ['neutral', colors.badgeTextNeutral, colors.badgeStrokeNeutral],
    ['primary', colors.badgeTextPrimary, colors.badgeStrokePrimary],
    ['success', colors.badgeTextSuccess, colors.badgeStrokeSuccess],
    ['warning', colors.badgeTextWarning, colors.badgeStrokeWarning],
    ['danger', colors.badgeTextDanger, colors.badgeStrokeDanger],
    ['info', colors.badgeTextInfo, colors.badgeStrokeInfo],
  ] as const)('draws the %s variant in its text and stroke tokens', (variant, text, stroke) => {
    renderWithTheme(
      <Badge variant={variant} testID="badge">
        Label
      </Badge>,
    );
    fireLayout('badge', { width: 64, height: 24 });
    expect(textColorOf('Label')).toBe(cssColor(text));
    expect(new Set(outlineStrokes('badge'))).toEqual(new Set([stroke]));
  });

  it('applies an accessibility label when provided', () => {
    renderWithTheme(
      <Badge testID="labelled" variant="danger" accessibilityLabel="3 errors">
        3
      </Badge>,
    );
    expect(screen.getByTestId('labelled')).toHaveAttribute('aria-label', '3 errors');
  });

  // iOS ignores a View's label unless `accessible` is true (GHD-87).
  it('makes a labelled badge accessible so its label is read', () => {
    renderWithTheme(
      <Badge testID="labelled" variant="danger" accessibilityLabel="3 errors">
        3
      </Badge>,
    );
    expect(screen.getByTestId('labelled')).toHaveAttribute('data-accessible', 'true');
  });

  it('leaves an unlabelled badge to its text', () => {
    renderWithTheme(<Badge testID="plain">New</Badge>);
    expect(screen.getByTestId('plain')).not.toHaveAttribute('data-accessible', 'true');
  });
});
