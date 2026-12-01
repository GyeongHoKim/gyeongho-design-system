import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithTheme } from '../test-utils.js';
import { Progress } from './Progress.js';

// Surface the native-only accessibility props, which react-native-web drops (GHD-87).
vi.mock('../theme/primitives.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../theme/primitives.js')>()),
  Box: (await import('../test/native-a11y.js')).NativeA11yBox,
}));

describe('Progress', () => {
  it('exposes a progressbar role with a label', () => {
    renderWithTheme(<Progress value={40} label="Upload" testID="p" />);
    const bar = screen.getByTestId('p');
    expect(bar).toHaveAttribute('role', 'progressbar');
    expect(bar).toHaveAttribute('aria-label', 'Upload');
    // Flat aria-value* props are what react-native-web actually forwards.
    expect(bar).toHaveAttribute('aria-valuenow', '40');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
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

  it('renders determinate and indeterminate without error', () => {
    renderWithTheme(
      <>
        <Progress value={0} label="empty" testID="empty" />
        <Progress value={100} label="full" testID="full" />
        <Progress label="loading" testID="indet" />
      </>,
    );
    for (const id of ['empty', 'full', 'indet']) {
      expect(screen.getByTestId(id)).toBeInTheDocument();
    }
  });
});
