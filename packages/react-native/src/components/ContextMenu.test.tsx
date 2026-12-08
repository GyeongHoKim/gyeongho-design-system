import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  darkTheme,
  expectNamedOverlay,
  expectScrimOutOfFocus,
  longPress,
  modalOverlay,
  panelCloseButton,
  renderWithTheme,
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

  it('renders in dark theme', () => {
    renderWithTheme(
      <ContextMenu triggerLabel="Row" trigger={<Text>Row</Text>} items={ACTIONS} testID="cm" />,
      darkTheme,
    );
    expect(screen.getByTestId('cm')).toBeInTheDocument();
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
