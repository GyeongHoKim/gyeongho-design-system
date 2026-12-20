import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  expectNamedOverlay,
  expectScrimOutOfFocus,
  modalOverlay,
  panelCloseButton,
  renderWithTheme,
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
