import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  cssColor,
  darkTheme,
  expectNamedOverlay,
  expectScrimOutOfFocus,
  floatingPanelOf,
  lightTheme,
  modalOverlay,
  panelCloseButton,
  renderWithTheme,
  stubWindowRect,
  textColorOf,
} from '../test-utils.js';
import { Menu, type MenuItem } from './Menu.js';

const ITEMS: MenuItem[] = [
  { value: 'edit', label: 'Edit' },
  { value: 'duplicate', label: 'Duplicate' },
  { value: 'delete', label: 'Delete' },
];

describe('Menu', () => {
  const trigger = () => screen.getByRole('button', { name: 'Actions' });

  it('renders a collapsed trigger', () => {
    renderWithTheme(<Menu label="Actions" items={ITEMS} />);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Edit')).toBeNull();
  });

  it('opens on press and shows the items', () => {
    renderWithTheme(<Menu label="Actions" items={ITEMS} />);
    fireEvent.click(trigger());
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menuitem', { name: 'Edit' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeInTheDocument();
  });

  it('fires onSelect with the item value and closes', () => {
    const onSelect = vi.fn();
    renderWithTheme(<Menu label="Actions" items={ITEMS} onSelect={onSelect} />);
    fireEvent.click(trigger());
    fireEvent.click(screen.getByRole('menuitem', { name: 'Duplicate' }));
    expect(onSelect).toHaveBeenCalledWith('duplicate');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('ignores a disabled item and stays open', () => {
    const onSelect = vi.fn();
    renderWithTheme(
      <Menu
        label="Actions"
        items={[{ value: 'archive', label: 'Archive', disabled: true }, ...ITEMS]}
        onSelect={onSelect}
      />,
    );
    fireEvent.click(trigger());
    fireEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByRole('menu', { name: 'Actions' })).toBeInTheDocument();
  });

  it('places the panel below the trigger, at least as wide as it', async () => {
    renderWithTheme(<Menu label="Actions" items={ITEMS} />);
    const width = lightTheme.overlayMinWidths.menu + 40;
    stubWindowRect(trigger(), { x: 24, y: 100, width, height: 32 });
    fireEvent.click(trigger());
    await waitFor(() => {
      const panel = getComputedStyle(floatingPanelOf(screen.getByRole('menu')));
      expect(panel.top).toBe(`${100 + 32 + lightTheme.spacing.xs}px`);
      expect(panel.left).toBe('24px');
      expect(panel.minWidth).toBe(`${width}px`);
    });
  });

  it('keeps the panel at its minimum width under a narrow trigger', async () => {
    renderWithTheme(<Menu label="Actions" items={ITEMS} />);
    stubWindowRect(trigger(), { x: 24, y: 100, width: 10, height: 32 });
    fireEvent.click(trigger());
    await waitFor(() => {
      const panel = getComputedStyle(floatingPanelOf(screen.getByRole('menu')));
      expect(panel.left).toBe('24px');
      expect(panel.minWidth).toBe(`${lightTheme.overlayMinWidths.menu}px`);
    });
  });

  describe.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ])('in the %s theme', (_name, theme) => {
    it('paints enabled and disabled items in their text tokens', () => {
      renderWithTheme(
        <Menu
          label="Actions"
          items={[{ value: 'archive', label: 'Archive', disabled: true }, ...ITEMS]}
        />,
        theme,
      );
      fireEvent.click(trigger());
      expect(textColorOf('Edit')).toBe(cssColor(theme.colors.menuItemTextDefault));
      expect(textColorOf('Archive')).toBe(cssColor(theme.colors.menuItemTextDisabled));
    });
  });

  it('stays closed when the menu is disabled', () => {
    renderWithTheme(<Menu label="Actions" items={ITEMS} disabled />);
    fireEvent.click(trigger());
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).toBeNull();
  });
});

describe('Menu overlay on the web (GHD-117)', () => {
  const openMenu = () => {
    renderWithTheme(<Menu label="Actions" items={ITEMS} testID="menu" />);
    fireEvent.click(screen.getByTestId('menu'));
  };

  it('names the overlay dialog after the label', () => {
    openMenu();
    expectNamedOverlay('Actions');
  });

  // Touch screen readers have no Escape key, and on the web the scrim takes no focus.
  it('has a Close button in the panel for touch screen readers (GHD-120)', async () => {
    openMenu();
    const close = await panelCloseButton('Close menu');
    expect(screen.getByRole('menu')).not.toContainElement(close);
    fireEvent.click(close);
    await waitFor(() => expect(modalOverlay()).toBeNull());
  });

  it('keeps the scrim out of focus and outside the menu', () => {
    openMenu();
    const scrim = screen.getByTestId('menu-scrim');
    expectScrimOutOfFocus(scrim);
    expect(scrim).not.toContainElement(screen.getByRole('menu', { name: 'Actions' }));
  });

  // react-native-web gives a disabled Pressable `tabindex="-1"`, and the Modal
  // focus trap focuses any element whose `focus()` succeeds (GHD-119).
  it('focuses the first enabled item when the panel opens, not a disabled one', () => {
    renderWithTheme(
      <Menu
        label="Actions"
        items={[{ value: 'archive', label: 'Archive', disabled: true }, ...ITEMS]}
        testID="menu"
      />,
    );
    fireEvent.click(screen.getByTestId('menu'));
    expect(screen.getByRole('menuitem', { name: 'Archive' })).not.toHaveAttribute('tabindex');
    expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveFocus();
  });

  it('closes from the scrim', () => {
    openMenu();
    fireEvent.click(screen.getByTestId('menu-scrim'));
    expect(screen.queryByRole('menu')).toBeNull();
    expect(modalOverlay()).toBeNull();
  });
});
