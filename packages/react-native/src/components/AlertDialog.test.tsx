import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  cssColor,
  darkTheme,
  expectNamedOverlay,
  expectScrimFill,
  expectScrimOutOfFocus,
  lightTheme,
  modalOverlay,
  renderWithTheme,
  setPlatformOS,
  textColorOf,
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

  it.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ])('paints the title and description in the alert dialog tokens (%s)', (_name, theme) => {
    renderWithTheme(
      <AlertDialog
        open
        onCancel={() => {}}
        onConfirm={() => {}}
        title="Are you sure?"
        description="This cannot be undone."
      />,
      theme,
    );
    expect(textColorOf('Are you sure?')).toBe(cssColor(theme.colors.alertDialogTextTitle));
    expect(textColorOf('This cannot be undone.')).toBe(cssColor(theme.colors.alertDialogTextBody));
  });

  it.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ])('fills the scrim with the alert dialog scrim token (%s)', (_name, theme) => {
    renderWithTheme(
      <AlertDialog
        open
        onCancel={() => {}}
        onConfirm={() => {}}
        title="Are you sure?"
        testID="ad"
      />,
      theme,
    );
    expectScrimFill(
      screen.getByTestId('ad-scrim'),
      theme.colors.alertDialogScrim,
      theme.modalScrimOpacity,
    );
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
    // The visible Cancel button already cancels, so the scrim is not a second one.
    it('exposes only the visible Cancel button', () => {
      setPlatformOS('android');
      renderWithTheme(dialog(true));
      expect(screen.getAllByRole('button', { name: 'Cancel' })).toHaveLength(1);
      expect(screen.getByTestId('alert-scrim')).not.toHaveAttribute('aria-label');
    });
  });
});
