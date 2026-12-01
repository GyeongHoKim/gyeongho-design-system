import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithTheme } from '../test-utils.js';
import { Spinner } from './Spinner.js';

// Surface the native-only accessibility props, which react-native-web drops (GHD-87).
vi.mock('../theme/primitives.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../theme/primitives.js')>()),
  Box: (await import('../test/native-a11y.js')).NativeA11yBox,
}));

describe('Spinner', () => {
  it('applies a default accessibility label and status role', () => {
    renderWithTheme(<Spinner testID="s" />);
    const el = screen.getByTestId('s');
    expect(el).toHaveAttribute('aria-label', 'Loading');
    expect(el).toHaveAttribute('role', 'status');
  });

  it('accepts a custom label', () => {
    renderWithTheme(<Spinner testID="s" label="Saving" />);
    expect(screen.getByTestId('s')).toHaveAttribute('aria-label', 'Saving');
  });

  // iOS only reads a View's label when `accessible` is true (GHD-87).
  it('is one accessible element so its label is read', () => {
    renderWithTheme(<Spinner testID="s" />);
    expect(screen.getByTestId('s')).toHaveAttribute('data-accessible', 'true');
  });

  it('renders every size without error', () => {
    renderWithTheme(
      <>
        <Spinner size="sm" testID="sm" />
        <Spinner size="md" testID="md" />
        <Spinner size="lg" testID="lg" />
      </>,
    );
    for (const id of ['sm', 'md', 'lg']) {
      expect(screen.getByTestId(id)).toBeInTheDocument();
    }
  });
});
