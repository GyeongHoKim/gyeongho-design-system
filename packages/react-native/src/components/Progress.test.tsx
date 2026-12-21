import { act, screen } from '@testing-library/react';
import { AccessibilityInfo, Animated } from 'react-native';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithTheme } from '../test-utils.js';
import { Progress } from './Progress.js';

// Surface the native-only accessibility props, which react-native-web drops (GHD-87).
vi.mock('../theme/primitives.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../theme/primitives.js')>()),
  Box: (await import('../test/native-a11y.js')).NativeA11yBox,
}));

describe('Progress', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is a progressbar named by its label that reports its value', () => {
    renderWithTheme(<Progress value={40} label="Upload" />);
    const bar = screen.getByRole('progressbar', { name: 'Upload' });
    // Flat aria-value* props are what react-native-web actually forwards.
    expect(bar).toHaveAttribute('aria-valuenow', '40');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
  });

  it('reports no value while indeterminate', () => {
    renderWithTheme(<Progress label="Loading" />);
    const bar = screen.getByRole('progressbar', { name: 'Loading' });
    expect(bar).not.toHaveAttribute('aria-valuenow');
    expect(bar).not.toHaveAttribute('aria-valuemin');
    expect(bar).not.toHaveAttribute('aria-valuemax');
  });

  // iOS only reads a View's role, label and value when `accessible` is true (GHD-87).
  it('is one accessible element, labelled or not', () => {
    renderWithTheme(
      <>
        <Progress value={40} label="Upload" testID="labelled" />
        <Progress value={40} testID="bare" />
      </>,
    );
    expect(screen.getByTestId('labelled')).toHaveAttribute('data-accessible', 'true');
    expect(screen.getByTestId('bare')).toHaveAttribute('data-accessible', 'true');
  });

  describe('sweep animation', () => {
    async function renderAndSettle(value?: number) {
      vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
      const loop = vi.spyOn(Animated, 'loop');
      renderWithTheme(<Progress value={value} label="Upload" />);
      await act(async () => {});
      return loop;
    }

    it('runs while indeterminate', async () => {
      const loop = await renderAndSettle();
      expect(loop).toHaveBeenCalledTimes(1);
    });

    it('does not run for a determinate bar', async () => {
      const loop = await renderAndSettle(40);
      expect(loop).not.toHaveBeenCalled();
    });
  });
});
