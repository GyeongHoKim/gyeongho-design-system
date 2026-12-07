import { fireEvent, screen } from '@testing-library/react';
import { Platform } from 'react-native';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  darkTheme,
  expectNamedOverlay,
  expectScrimOutOfFocus,
  modalOverlay,
  renderWithTheme,
} from '../test-utils.js';
import { AlertDialog } from './AlertDialog.js';

describe('AlertDialog', () => {
  it('renders the title and description when open', () => {
    renderWithTheme(
      <AlertDialog
        open
        onCancel={() => {}}
        onConfirm={() => {}}
        title="Delete file?"
        description="This cannot be undone."
      />,
    );
    expect(screen.getByText('Delete file?')).toBeInTheDocument();
    expect(screen.getByText('This cannot be undone.')).toBeInTheDocument();
  });

  it('fires onConfirm and onCancel from the actions', () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    renderWithTheme(
      <AlertDialog
        open
        onCancel={onCancel}
        onConfirm={onConfirm}
        title="Delete file?"
        confirmLabel="Delete"
        destructive
        testID="ad"
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('renders in dark theme', () => {
    renderWithTheme(
      <AlertDialog open onCancel={() => {}} onConfirm={() => {}} title="Are you sure?" />,
      darkTheme,
    );
    expect(screen.getByText('Are you sure?')).toBeInTheDocument();
  });
});

describe('AlertDialog overlay on the web (GHD-117)', () => {
  const dialog = (open: boolean, onCancel = () => {}) => (
    <AlertDialog
      open={open}
      onCancel={onCancel}
      onConfirm={() => {}}
      title="Delete file?"
      testID="alert"
    />
  );

  it('names the overlay dialog after the title', () => {
    renderWithTheme(dialog(true));
    expectNamedOverlay('Delete file?');
  });

  it('keeps the scrim out of focus, and pressing it still cancels', () => {
    const onCancel = vi.fn();
    renderWithTheme(dialog(true, onCancel));
    const scrim = screen.getByTestId('alert-scrim');
    expectScrimOutOfFocus(scrim);
    fireEvent.click(scrim);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('removes the overlay as soon as it closes', () => {
    const { rerender } = renderWithTheme(dialog(true));
    rerender(dialog(false));
    expect(modalOverlay()).toBeNull();
  });

  describe('on iOS and Android', () => {
    const webOS = Platform.OS;
    afterEach(() => Object.defineProperty(Platform, 'OS', { value: webOS, configurable: true }));

    // The visible Cancel button already cancels, so the scrim is not a second one.
    it('exposes only the visible Cancel button', () => {
      Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
      renderWithTheme(dialog(true));
      expect(screen.getAllByRole('button', { name: 'Cancel' })).toHaveLength(1);
      expect(screen.getByTestId('alert-scrim')).not.toHaveAttribute('aria-label');
    });
  });
});
