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
import { Sheet } from './Sheet.js';

describe('Sheet', () => {
  it('renders the title and content when open', () => {
    renderWithTheme(
      <Sheet open onClose={() => {}} title="Filters">
        <Text>Body</Text>
      </Sheet>,
    );
    expect(screen.getByText('Filters')).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
  });

  it('closes from the scrim', () => {
    const onClose = vi.fn();
    renderWithTheme(
      <Sheet open onClose={onClose} side="left" title="Filters" testID="sheet">
        <Text>Body</Text>
      </Sheet>,
    );
    fireEvent.click(screen.getByTestId('sheet-scrim'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  describe.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ])('in the %s theme', (_name, theme) => {
    it('paints the title and plain-text content in the text tokens', () => {
      renderWithTheme(
        <Sheet open onClose={() => {}} side="bottom" title="Filters">
          Body
        </Sheet>,
        theme,
      );
      expect(textColorOf('Filters')).toBe(cssColor(theme.colors.textPrimary));
      expect(textColorOf('Body')).toBe(cssColor(theme.colors.textSecondary));
    });

    it('fills the scrim with the sheetScrim token', () => {
      renderWithTheme(
        <Sheet open onClose={() => {}} title="Filters" testID="sheet">
          Body
        </Sheet>,
        theme,
      );
      expectScrimFill(
        screen.getByTestId('sheet-scrim'),
        theme.colors.sheetScrim,
        theme.modalScrimOpacity,
      );
    });
  });
});

describe('Sheet overlay on the web (GHD-117)', () => {
  const panel = (open: boolean) => (
    <Sheet open={open} onClose={() => {}} title="Filters" testID="sheet">
      <Text>Body</Text>
    </Sheet>
  );

  it('names the overlay dialog after the title', () => {
    renderWithTheme(panel(true));
    expectNamedOverlay('Filters');
  });

  it('names the overlay dialog after accessibilityLabel without a title (GHD-138)', () => {
    renderWithTheme(
      <Sheet open onClose={() => {}} accessibilityLabel="Quick actions">
        <Text>Body</Text>
      </Sheet>,
    );
    expectNamedOverlay('Quick actions');
  });

  // The name already skips an empty title, so the panel shows no empty heading either.
  it('renders an empty title as no title', () => {
    const overlayWith = (title?: string) => {
      const { unmount } = renderWithTheme(
        <Sheet open onClose={() => {}} title={title} accessibilityLabel="Quick actions">
          Body
        </Sheet>,
      );
      const html = modalOverlay()?.innerHTML;
      unmount();
      return html;
    };
    expect(overlayWith('')).toBe(overlayWith(undefined));
  });

  it('keeps the visible title as the name when accessibilityLabel is also set (GHD-138)', () => {
    renderWithTheme(
      <Sheet open onClose={() => {}} title="Settings" accessibilityLabel="Quick actions">
        <Text>Body</Text>
      </Sheet>,
    );
    expectNamedOverlay('Settings');
  });

  // Touch screen readers have no Escape key, and on the web the scrim takes no focus.
  it('has a Close button in the panel for touch screen readers (GHD-120)', async () => {
    const onClose = vi.fn();
    renderWithTheme(
      <Sheet open onClose={onClose} title="Filters">
        <Text>Body</Text>
      </Sheet>,
    );
    fireEvent.click(await panelCloseButton('Close'));
    expect(onClose).toHaveBeenCalledOnce();
  });

  // Children with their own close control would make two buttons with one name.
  it('leaves the Close button out with closeButton={false}', () => {
    renderWithTheme(
      <Sheet open onClose={() => {}} title="Filters" closeButton={false}>
        <Text>Body</Text>
      </Sheet>,
    );
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  });

  it('keeps the scrim out of focus', () => {
    renderWithTheme(panel(true));
    expectScrimOutOfFocus(screen.getByTestId('sheet-scrim'));
  });

  it('removes the overlay as soon as it closes', () => {
    const { rerender } = renderWithTheme(panel(true));
    rerender(panel(false));
    expect(modalOverlay()).toBeNull();
  });
});
