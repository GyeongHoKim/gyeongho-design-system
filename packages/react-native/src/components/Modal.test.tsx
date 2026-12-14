import { fireEvent, screen } from '@testing-library/react';
import { Platform } from 'react-native';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  expectNamedOverlay,
  expectScrimOutOfFocus,
  modalOverlay,
  panelCloseButton,
  renderWithTheme,
} from '../test-utils.js';
import { Text } from '../theme/primitives.js';
import { Modal } from './Modal.js';

describe('Modal', () => {
  it('does not render its content when closed', () => {
    renderWithTheme(
      <Modal open={false} onClose={() => {}} title="Settings">
        <Text>Body</Text>
      </Modal>,
    );
    expect(screen.queryByText('Body')).toBeNull();
  });

  it('renders a dialog with the title and body when open', () => {
    renderWithTheme(
      <Modal open onClose={() => {}} title="Settings">
        <Text>Body</Text>
      </Modal>,
    );
    expect(screen.getByText('Settings')).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
  });

  it('closes when the scrim is tapped', () => {
    const onClose = vi.fn();
    renderWithTheme(
      <Modal open onClose={onClose} title="Settings" testID="modal">
        <Text>Body</Text>
      </Modal>,
    );
    fireEvent.click(screen.getByTestId('modal-scrim'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('Modal overlay (GHD-117)', () => {
  const modal = (open: boolean) => (
    <Modal open={open} onClose={() => {}} title="Settings" testID="modal">
      <Text>Body</Text>
    </Modal>
  );

  it('names the overlay dialog after the title on the web', () => {
    renderWithTheme(modal(true));
    expectNamedOverlay('Settings');
  });

  it('names the overlay dialog after accessibilityLabel without a title (GHD-138)', () => {
    renderWithTheme(
      <Modal open onClose={() => {}} accessibilityLabel="Quick actions">
        <Text>Body</Text>
      </Modal>,
    );
    expectNamedOverlay('Quick actions');
  });

  it('keeps the visible title as the name when accessibilityLabel is also set (GHD-138)', () => {
    renderWithTheme(
      <Modal open onClose={() => {}} title="Settings" accessibilityLabel="Quick actions">
        <Text>Body</Text>
      </Modal>,
    );
    expectNamedOverlay('Settings');
  });

  // Touch screen readers have no Escape key, and on the web the scrim takes no focus.
  it('has a Close button in the panel for touch screen readers (GHD-120)', async () => {
    const onClose = vi.fn();
    renderWithTheme(
      <Modal open onClose={onClose} title="Settings">
        <Text>Body</Text>
      </Modal>,
    );
    fireEvent.click(await panelCloseButton('Close dialog'));
    expect(onClose).toHaveBeenCalledOnce();
  });

  // Children with their own close control would make two buttons with one name.
  it('leaves the Close button out with closeButton={false}', () => {
    renderWithTheme(
      <Modal open onClose={() => {}} title="Settings" closeButton={false}>
        <Text>Body</Text>
      </Modal>,
    );
    expect(screen.queryByRole('button', { name: 'Close dialog' })).toBeNull();
  });

  it('keeps the scrim out of focus on the web', () => {
    renderWithTheme(modal(true));
    expectScrimOutOfFocus(screen.getByTestId('modal-scrim'));
  });

  it('removes the overlay as soon as it closes', () => {
    const { rerender } = renderWithTheme(modal(true));
    rerender(modal(false));
    expect(modalOverlay()).toBeNull();
  });
  describe('on iOS and Android', () => {
    const webOS = Platform.OS;
    afterEach(() => Object.defineProperty(Platform, 'OS', { value: webOS, configurable: true }));

    it('exposes the scrim as a Close dialog button', () => {
      Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
      renderWithTheme(modal(true));
      expect(screen.getByTestId('modal-scrim')).toHaveAttribute('role', 'button');
      expect(screen.getByTestId('modal-scrim')).toHaveAttribute('aria-label', 'Close dialog');
    });

    // A button that does nothing would mislead screen reader users.
    it('does not expose the scrim as a button when pressing it does not close', () => {
      Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
      renderWithTheme(
        <Modal open onClose={() => {}} title="Settings" closeOnScrimClick={false} testID="modal">
          <Text>Body</Text>
        </Modal>,
      );
      const scrim = screen.getByTestId('modal-scrim');
      expect(scrim).not.toHaveAttribute('role');
      expect(scrim).not.toHaveAttribute('aria-label');
      expect(scrim).not.toHaveAttribute('tabindex');
    });
  });
});
