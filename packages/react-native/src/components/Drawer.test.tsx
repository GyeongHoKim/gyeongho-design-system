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
  panelCloseButton,
  renderWithTheme,
  textColorOf,
} from '../test-utils.js';
import { Text } from '../theme/primitives.js';
import { Drawer } from './Drawer.js';

describe('Drawer', () => {
  it('renders the title and content when open', () => {
    renderWithTheme(
      <Drawer open onClose={() => {}} title="Menu">
        <Text>Body</Text>
      </Drawer>,
    );
    expect(screen.getByText('Menu')).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
  });

  it('closes from the scrim', () => {
    const onClose = vi.fn();
    renderWithTheme(
      <Drawer open onClose={onClose} title="Menu" testID="drawer">
        <Text>Body</Text>
      </Drawer>,
    );
    fireEvent.click(screen.getByTestId('drawer-scrim'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  describe.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ])('in the %s theme', (_name, theme) => {
    it('paints the title and plain-text content in the text tokens', () => {
      renderWithTheme(
        <Drawer open onClose={() => {}} title="Menu">
          Body
        </Drawer>,
        theme,
      );
      expect(textColorOf('Menu')).toBe(cssColor(theme.colors.textPrimary));
      expect(textColorOf('Body')).toBe(cssColor(theme.colors.textSecondary));
    });

    it('fills the scrim with the drawerScrim token', () => {
      renderWithTheme(
        <Drawer open onClose={() => {}} title="Menu" testID="drawer">
          Body
        </Drawer>,
        theme,
      );
      expectScrimFill(
        screen.getByTestId('drawer-scrim'),
        theme.colors.drawerScrim,
        theme.modalScrimOpacity,
      );
    });
  });
});

describe('Drawer overlay on the web (GHD-117)', () => {
  const panel = (open: boolean) => (
    <Drawer open={open} onClose={() => {}} title="Filters" testID="drawer">
      <Text>Body</Text>
    </Drawer>
  );

  it('names the overlay dialog after the title', () => {
    renderWithTheme(panel(true));
    expectNamedOverlay('Filters');
  });

  it('names the overlay dialog after accessibilityLabel without a title (GHD-138)', () => {
    renderWithTheme(
      <Drawer open onClose={() => {}} accessibilityLabel="Quick actions">
        <Text>Body</Text>
      </Drawer>,
    );
    expectNamedOverlay('Quick actions');
  });

  // The name already skips an empty title, so the panel shows no empty heading either.
  it('renders an empty title as no title', () => {
    const overlayWith = (title?: string) => {
      const { unmount } = renderWithTheme(
        <Drawer open onClose={() => {}} title={title} accessibilityLabel="Quick actions">
          Body
        </Drawer>,
      );
      const html = modalOverlay()?.innerHTML;
      unmount();
      return html;
    };
    expect(overlayWith('')).toBe(overlayWith(undefined));
  });

  it('keeps the visible title as the name when accessibilityLabel is also set (GHD-138)', () => {
    renderWithTheme(
      <Drawer open onClose={() => {}} title="Settings" accessibilityLabel="Quick actions">
        <Text>Body</Text>
      </Drawer>,
    );
    expectNamedOverlay('Settings');
  });

  // Touch screen readers have no Escape key, and on the web the scrim takes no focus.
  it('has a Close button in the panel for touch screen readers (GHD-120)', async () => {
    const onClose = vi.fn();
    renderWithTheme(
      <Drawer open onClose={onClose} title="Filters">
        <Text>Body</Text>
      </Drawer>,
    );
    fireEvent.click(await panelCloseButton('Close'));
    expect(onClose).toHaveBeenCalledOnce();
  });

  // Children with their own close control would make two buttons with one name.
  it('leaves the Close button out with closeButton={false}', () => {
    renderWithTheme(
      <Drawer open onClose={() => {}} title="Filters" closeButton={false}>
        <Text>Body</Text>
      </Drawer>,
    );
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  });

  it('keeps the scrim out of focus', () => {
    renderWithTheme(panel(true));
    expectScrimOutOfFocus(screen.getByTestId('drawer-scrim'));
  });

  it('removes the overlay as soon as it closes', () => {
    const { rerender } = renderWithTheme(panel(true));
    rerender(panel(false));
    expect(modalOverlay()).toBeNull();
  });
});
