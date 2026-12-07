import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  darkTheme,
  expectNamedOverlay,
  expectScrimOutOfFocus,
  modalOverlay,
  renderWithTheme,
} from '../test-utils.js';
import { lightTheme } from '../theme/theme.js';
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

  it('keeps the scrim out of focus', () => {
    renderWithTheme(palette(true));
    expectScrimOutOfFocus(screen.getByTestId('cmd-scrim'));
  });

  it('removes the overlay as soon as it closes', () => {
    const { rerender } = renderWithTheme(palette(true));
    rerender(palette(false));
    expect(modalOverlay()).toBeNull();
  });
});
