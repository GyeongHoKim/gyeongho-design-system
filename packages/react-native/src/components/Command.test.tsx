import { act, fireEvent, screen } from '@testing-library/react';
import { useState } from 'react';
import { TextInput } from 'react-native';
import { describe, expect, it, vi } from 'vitest';
import {
  darkTheme,
  expectNamedOverlay,
  expectScrimOutOfFocus,
  focusBrackets,
  modalOverlay,
  panelCloseButton,
  renderWithTheme,
} from '../test-utils.js';
import { lightTheme } from '../theme/theme.js';
import { Button } from './Button.js';
import { Command, type CommandItem } from './Command.js';

const ITEMS: CommandItem[] = [
  { value: 'new', label: 'New file', group: 'File' },
  { value: 'open', label: 'Open file', group: 'File' },
  { value: 'theme', label: 'Toggle theme', group: 'View', keywords: ['dark', 'light'] },
];

describe('Command', () => {
  it('renders nothing when closed', () => {
    renderWithTheme(<Command open={false} onClose={() => {}} items={ITEMS} />);
    expect(screen.queryByText('New file')).toBeNull();
  });

  it('lists commands and group headings when open', () => {
    renderWithTheme(<Command open onClose={() => {}} items={ITEMS} testID="cmd" />);
    expect(screen.getByText('New file')).toBeInTheDocument();
    expect(screen.getByText('Toggle theme')).toBeInTheDocument();
    expect(screen.getByText('File')).toBeInTheDocument();
    expect(screen.getByText('View')).toBeInTheDocument();
  });

  it('filters by label and keywords', () => {
    renderWithTheme(<Command open onClose={() => {}} items={ITEMS} testID="cmd" />);
    fireEvent.change(screen.getByTestId('cmd-search'), { target: { value: 'dark' } });
    expect(screen.getByText('Toggle theme')).toBeInTheDocument();
    expect(screen.queryByText('New file')).toBeNull();
  });

  it.each([
    ['ignores spaces around the query', 'dark ', 'Toggle theme'],
    ['matches a query that runs from the label into a keyword', 'theme dark', 'Toggle theme'],
  ])('%s', (_title, query, label) => {
    renderWithTheme(<Command open onClose={() => {}} items={ITEMS} testID="cmd" />);
    fireEvent.change(screen.getByTestId('cmd-search'), { target: { value: query } });
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.queryByText('New file')).toBeNull();
  });

  it('does not match a group heading', () => {
    renderWithTheme(
      <Command open onClose={() => {}} items={ITEMS} emptyText="Nothing" testID="cmd" />,
    );
    fireEvent.change(screen.getByTestId('cmd-search'), { target: { value: 'view' } });
    expect(screen.queryByText('Toggle theme')).toBeNull();
    expect(screen.getByText('Nothing')).toBeInTheDocument();
  });

  it('shows empty text when nothing matches', () => {
    renderWithTheme(
      <Command open onClose={() => {}} items={ITEMS} emptyText="Nothing" testID="cmd" />,
    );
    fireEvent.change(screen.getByTestId('cmd-search'), { target: { value: 'zzz' } });
    expect(screen.getByText('Nothing')).toBeInTheDocument();
  });

  it('selects a command and closes (dark theme)', () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();
    renderWithTheme(
      <Command open onClose={onClose} items={ITEMS} onSelect={onSelect} testID="cmd" />,
      darkTheme,
    );
    fireEvent.click(screen.getByText('Open file'));
    expect(onSelect).toHaveBeenCalledWith('open');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  describe('placeholder colour (GHD-108)', () => {
    const placeholderColor = (el: HTMLElement) =>
      el.style.getPropertyValue('--placeholderTextColor');

    it('paints the search placeholder with the command input placeholder token', () => {
      renderWithTheme(<Command open onClose={() => {}} items={ITEMS} testID="cmd" />);
      expect(placeholderColor(screen.getByTestId('cmd-search'))).toBe(
        lightTheme.colors.commandInputPlaceholder,
      );
    });
  });
});

describe('Command overlay on the web (GHD-117)', () => {
  const palette = (open: boolean) => (
    <Command
      open={open}
      onClose={() => {}}
      items={ITEMS}
      placeholder="Search commands"
      testID="cmd"
    />
  );

  it('names the overlay dialog after the search placeholder', () => {
    renderWithTheme(palette(true));
    expectNamedOverlay('Search commands');
  });

  // Touch screen readers have no Escape key, and on the web the scrim takes no focus.
  it('has a Close button in the panel for touch screen readers (GHD-120)', async () => {
    const onClose = vi.fn();
    renderWithTheme(<Command open onClose={onClose} items={ITEMS} placeholder="Search commands" />);
    const close = await panelCloseButton('Close');
    expect(screen.getByRole('menu')).not.toContainElement(close);
    fireEvent.click(close);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('keeps the scrim out of focus', () => {
    renderWithTheme(palette(true));
    expectScrimOutOfFocus(screen.getByTestId('cmd-scrim'));
  });

  // react-native-web gives a disabled Pressable `tabindex="-1"`, and the Modal
  // focus trap focuses any element whose `focus()` succeeds, so Shift+Tab from
  // the search field could wrap onto a disabled last item (GHD-119).
  it('skips a disabled last item when Shift+Tab wraps around the panel', () => {
    renderWithTheme(
      <Command
        open
        onClose={() => {}}
        items={[...ITEMS, { value: 'quit', label: 'Quit', disabled: true }]}
        testID="cmd"
      />,
    );
    expect(screen.getByRole('menuitem', { name: 'Quit' })).not.toHaveAttribute('tabindex');
    const { leading } = focusBrackets('Type a command…');
    // Shift+Tab from the search field focuses the trap's leading bracket, and
    // the trap moves focus to the last element in the panel it can focus: the
    // panel's Close button, after the items (GHD-120), never a disabled item.
    expect(screen.getByTestId('cmd-search')).toHaveFocus();
    act(() => leading.focus());
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('removes the overlay as soon as it closes', () => {
    const { rerender } = renderWithTheme(palette(true));
    rerender(palette(false));
    expect(modalOverlay()).toBeNull();
  });
});

/** Opens the palette from a GHDS Button, or from a plain HTML button. */
function Opener({ plain = false }: { plain?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {plain ? (
        <button type="button" aria-label="Open palette" onClick={() => setOpen(true)} />
      ) : (
        <Button label="Open palette" onPress={() => setOpen(true)} />
      )}
      <Command open={open} onClose={() => setOpen(false)} items={ITEMS} testID="cmd" />
    </>
  );
}

/** A command that unmounts the palette and opens an editor that takes the focus. */
function OpensEditor() {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  return (
    <>
      <Button label="Open palette" onPress={() => setOpen(true)} />
      {open && (
        <Command
          open
          onClose={() => setOpen(false)}
          onSelect={() => {
            setOpen(false);
            setEditing(true);
          }}
          items={ITEMS}
          testID="cmd"
        />
      )}
      {editing && <TextInput autoFocus accessibilityLabel="Editor" />}
    </>
  );
}

// See Combobox (GHD-122): the palette returns the focus to the element that
// had it before it opened, such as the button that opened it.
describe('Command focus on the web (GHD-122)', () => {
  const openFrom = (ui = <Opener />) => {
    renderWithTheme(ui);
    const button = screen.getByRole('button', { name: 'Open palette' });
    act(() => button.focus());
    fireEvent.click(button);
    return button;
  };

  it('focuses the search box when it opens', () => {
    openFrom();
    expect(screen.getByTestId('cmd-search')).toHaveFocus();
  });

  it('returns the focus to the opener when Escape closes it', () => {
    const button = openFrom();
    fireEvent.keyUp(document, { key: 'Escape' });
    expect(screen.queryByTestId('cmd-search')).toBeNull();
    expect(button).toHaveFocus();
  });

  // react-native-web's `UIManager.focus` gives an element without a tabindex
  // `tabindex="-1"`, which takes a plain button out of the Tab order.
  it('leaves a plain HTML opener in the Tab order', () => {
    const button = openFrom(<Opener plain />);
    fireEvent.keyUp(document, { key: 'Escape' });
    expect(button).toHaveFocus();
    expect(button).not.toHaveAttribute('tabindex');
  });

  it('returns the focus when the palette unmounts on close', () => {
    const button = openFrom(<OpensEditor />);
    fireEvent.keyUp(document, { key: 'Escape' });
    expect(screen.queryByTestId('cmd-search')).toBeNull();
    expect(button).toHaveFocus();
  });

  it('leaves the focus where a command moved it', () => {
    openFrom(<OpensEditor />);
    fireEvent.click(screen.getByRole('menuitem', { name: 'New file' }));
    expect(screen.queryByTestId('cmd-search')).toBeNull();
    expect(screen.getByLabelText('Editor')).toHaveFocus();
  });
});
