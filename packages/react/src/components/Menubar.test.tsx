import { tokens } from '@ghds/tokens';
import { fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Menubar, type MenubarMenu } from './Menubar.js';

const MENUS: MenubarMenu[] = [
  {
    label: 'File',
    items: [
      { value: 'new', label: 'New' },
      { value: 'share', label: 'Share', disabled: true },
      { value: 'open', label: 'Open' },
    ],
  },
  {
    label: 'Edit',
    items: [
      { value: 'undo', label: 'Undo' },
      { value: 'redo', label: 'Redo' },
    ],
  },
  {
    label: 'View',
    items: [{ value: 'zoom', label: 'Zoom' }],
  },
];

const trigger = (name: string) => screen.getByRole('menuitem', { name });

describe('Menubar', () => {
  it('renders a menubar of menu buttons', () => {
    render(<Menubar menus={MENUS} aria-label="Main" />);
    expect(screen.getByRole('menubar', { name: 'Main' })).toBeInTheDocument();
    expect(trigger('File')).toHaveAttribute('aria-haspopup', 'menu');
  });

  it('opens a menu on click and selects an item', async () => {
    const onSelect = vi.fn();
    render(<Menubar menus={MENUS} onSelect={onSelect} aria-label="Main" />);
    await userEvent.click(trigger('File'));
    expect(screen.getByRole('menuitem', { name: 'Open' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Open' }));
    expect(onSelect).toHaveBeenCalledWith('open');
  });

  it('moves focus between triggers with arrow keys (roving tabindex)', async () => {
    render(<Menubar menus={MENUS} aria-label="Main" />);
    const file = trigger('File');
    const edit = trigger('Edit');
    expect(file).toHaveAttribute('tabindex', '0');
    expect(edit).toHaveAttribute('tabindex', '-1');
    file.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(edit).toHaveFocus();
  });

  it.each(['{ArrowDown}', '{Enter}', '[Space]'])(
    'opens the menu with %s on a trigger and focuses its first item',
    async (key) => {
      render(<Menubar menus={MENUS} aria-label="Main" />);
      trigger('File').focus();
      await userEvent.keyboard(key);
      expect(trigger('File')).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByRole('menuitem', { name: 'New' })).toHaveFocus();
    },
  );

  it('skips disabled items with ArrowDown and ArrowUp', async () => {
    render(<Menubar menus={MENUS} aria-label="Main" />);
    trigger('File').focus();
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Open' })).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(screen.getByRole('menuitem', { name: 'New' })).toHaveFocus();
  });

  it('switches to the neighbouring menu with ArrowRight and ArrowLeft while open', async () => {
    render(<Menubar menus={MENUS} aria-label="Main" />);
    trigger('File').focus();
    await userEvent.keyboard('{ArrowDown}');

    await userEvent.keyboard('{ArrowRight}');
    expect(trigger('File')).toHaveAttribute('aria-expanded', 'false');
    expect(trigger('Edit')).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu', { name: 'Edit' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Undo' })).toHaveFocus();

    await userEvent.keyboard('{ArrowLeft}');
    expect(trigger('File')).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menuitem', { name: 'New' })).toHaveFocus();

    await userEvent.keyboard('{ArrowLeft}');
    expect(trigger('View')).toHaveAttribute('aria-expanded', 'true');
  });

  it.each(['{Enter}', '[Space]'])('selects the focused item with %s', async (key) => {
    const onSelect = vi.fn();
    render(<Menubar menus={MENUS} onSelect={onSelect} aria-label="Main" />);
    trigger('Edit').focus();
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard(key);
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('redo');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger('Edit')).toHaveFocus();
  });

  it('closes on Escape and returns focus to the trigger', async () => {
    render(<Menubar menus={MENUS} aria-label="Main" />);
    await userEvent.click(trigger('File'));
    expect(screen.getByRole('menuitem', { name: 'New' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menuitem', { name: 'New' })).toBeNull();
    expect(trigger('File')).toHaveFocus();
  });

  it('closes on Tab and leaves the focus move to the browser', async () => {
    render(<Menubar menus={MENUS} aria-label="Main" />);
    trigger('File').focus();
    await userEvent.keyboard('{ArrowDown}');
    const item = screen.getByRole('menuitem', { name: 'New' });
    // fireEvent skips the browser's own Tab move, so any focus change here comes from Menubar.
    const notPrevented = fireEvent.keyDown(item, { key: 'Tab' });
    expect(notPrevented).toBe(true);
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger('File')).toHaveAttribute('aria-expanded', 'false');
    expect(trigger('File')).not.toHaveFocus();
  });

  it('closes on a pointer press outside the menu', async () => {
    render(<Menubar menus={MENUS} aria-label="Main" />);
    await userEvent.click(trigger('File'));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await userEvent.click(document.body);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('ignores clicks on a disabled item', async () => {
    const onSelect = vi.fn();
    render(<Menubar menus={MENUS} onSelect={onSelect} aria-label="Main" />);
    await userEvent.click(trigger('File'));
    const share = screen.getByRole('menuitem', { name: 'Share' });
    expect(share).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(share);
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByRole('menu', { name: 'File' })).toBeInTheDocument();
  });

  it('sizes the dropdown panel from the comp.menubar.panel.minWidth token', async () => {
    render(<Menubar menus={MENUS} aria-label="Main" />);
    await userEvent.click(trigger('File'));
    expect(screen.getByRole('menu', { name: 'File' }).style.minWidth).toBe(
      tokens.comp.menubar.panel.minWidth,
    );
  });
});
