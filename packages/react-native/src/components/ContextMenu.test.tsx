import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  cssColor,
  darkTheme,
  expectNamedOverlay,
  expectScrimOutOfFocus,
  floatingPanelOf,
  lightTheme,
  longPress,
  modalOverlay,
  panelCloseButton,
  renderWithTheme,
  stubWindowRect,
  textColorOf,
} from '../test-utils.js';
import { Text } from '../theme/primitives.js';
import { ContextMenu, type ContextMenuAction } from './ContextMenu.js';

const ACTIONS: ContextMenuAction[] = [
  { value: 'copy', label: 'Copy' },
  { value: 'delete', label: 'Delete', destructive: true },
];

describe('ContextMenu', () => {
  // The web build opens on right-click; touch has no right-click, so this opens
  // on long-press.
  it('renders the trigger closed', () => {
    renderWithTheme(
      <ContextMenu triggerLabel="Row" trigger={<Text>Row</Text>} items={ACTIONS} testID="cm" />,
    );
    const trigger = screen.getByTestId('cm');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(screen.queryByText('Copy')).toBeNull();
  });

  it('places the menu below the trigger', async () => {
    renderWithTheme(
      <ContextMenu triggerLabel="Row" trigger={<Text>Row</Text>} items={ACTIONS} testID="cm" />,
    );
    stubWindowRect(screen.getByTestId('cm'), { x: 24, y: 100, width: 200, height: 32 });
    longPress(screen.getByTestId('cm'));
    await waitFor(() => {
      const panel = getComputedStyle(floatingPanelOf(screen.getByRole('menu')));
      expect(panel.top).toBe(`${100 + 32 + lightTheme.spacing.xs}px`);
      expect(panel.left).toBe('24px');
      expect(panel.minWidth).toBe(`${lightTheme.overlayMinWidths.contextMenu}px`);
    });
  });

  describe.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ])('in the %s theme', (_name, theme) => {
    it('paints plain, destructive and disabled actions in their tokens', () => {
      renderWithTheme(
        <ContextMenu
          triggerLabel="Row"
          trigger={<Text>Row</Text>}
          items={[
            ...ACTIONS,
            { value: 'share', label: 'Share', disabled: true },
            { value: 'purge', label: 'Purge', destructive: true, disabled: true },
          ]}
          testID="cm"
        />,
        theme,
      );
      longPress(screen.getByTestId('cm'));
      expect(textColorOf('Copy')).toBe(cssColor(theme.colors.contextMenuText));
      expect(textColorOf('Delete')).toBe(cssColor(theme.colors.contextMenuItemDanger));
      expect(textColorOf('Share')).toBe(cssColor(theme.colors.textDisabled));
      expect(textColorOf('Purge')).toBe(cssColor(theme.colors.textDisabled));
    });
  });

  describe('under the dark theme', () => {
    const openMenu = (items: ContextMenuAction[], onSelect = vi.fn()) => {
      renderWithTheme(
        <ContextMenu
          triggerLabel="Row"
          trigger={<Text>Row</Text>}
          items={items}
          onSelect={onSelect}
          testID="cm"
        />,
        darkTheme,
      );
      longPress(screen.getByRole('button', { name: 'Row' }));
      return onSelect;
    };

    it('expands the trigger on long-press', () => {
      openMenu(ACTIONS);
      expect(screen.getByRole('button', { name: 'Row' })).toHaveAttribute('aria-expanded', 'true');
    });

    it('calls onSelect with the chosen action and closes', () => {
      const onSelect = openMenu(ACTIONS);
      fireEvent.click(screen.getByRole('menuitem', { name: 'Copy' }));
      expect(onSelect).toHaveBeenCalledWith('copy');
      expect(screen.queryByRole('menu')).toBeNull();
      expect(modalOverlay()).toBeNull();
      expect(screen.getByRole('button', { name: 'Row' })).toHaveAttribute('aria-expanded', 'false');
    });

    it('ignores a disabled action and stays open', () => {
      const onSelect = openMenu([{ value: 'share', label: 'Share', disabled: true }, ...ACTIONS]);
      fireEvent.click(screen.getByRole('menuitem', { name: 'Share' }));
      expect(onSelect).not.toHaveBeenCalled();
      expect(screen.getByRole('menu', { name: 'Row' })).toBeInTheDocument();
    });
  });
});

describe('ContextMenu overlay on the web (GHD-117)', () => {
  const openMenu = (items = ACTIONS) => {
    renderWithTheme(
      <ContextMenu triggerLabel="Row" trigger={<Text>Row</Text>} items={items} testID="cm" />,
    );
    longPress(screen.getByTestId('cm'));
  };

  it('names the overlay dialog after the trigger', () => {
    openMenu();
    expectNamedOverlay('Row');
    expect(screen.getByRole('menu', { name: 'Row' })).toBeInTheDocument();
  });

  // Touch screen readers have no Escape key, and on the web the scrim takes no focus.
  it('has a Close button in the panel for touch screen readers (GHD-120)', async () => {
    openMenu();
    const close = await panelCloseButton('Close menu');
    expect(screen.getByRole('menu')).not.toContainElement(close);
    fireEvent.click(close);
    await waitFor(() => expect(modalOverlay()).toBeNull());
  });

  it('keeps the scrim out of focus', () => {
    openMenu();
    expectScrimOutOfFocus(screen.getByTestId('cm-scrim'));
  });

  // react-native-web gives a disabled Pressable `tabindex="-1"`, and the Modal
  // focus trap focuses any element whose `focus()` succeeds (GHD-119).
  it('focuses the first enabled item when the menu opens, not a disabled one', () => {
    openMenu([{ value: 'share', label: 'Share', disabled: true }, ...ACTIONS]);
    expect(screen.getByRole('menuitem', { name: 'Share' })).not.toHaveAttribute('tabindex');
    expect(screen.getByRole('menuitem', { name: 'Copy' })).toHaveFocus();
  });

  it('removes the overlay as soon as it closes', () => {
    openMenu();
    fireEvent.click(screen.getByTestId('cm-scrim'));
    expect(screen.queryByRole('menu')).toBeNull();
    expect(modalOverlay()).toBeNull();
  });
});
