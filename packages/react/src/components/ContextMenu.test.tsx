import { tokens } from '@ghds/tokens';
import { fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cssVars } from '../lib/cssVars.js';
import { expectPanelAt, stubViewport } from '../test/floating.js';
import { ContextMenu, type ContextMenuItem } from './ContextMenu.js';

const ITEMS: ContextMenuItem[] = [
  { value: 'copy', label: 'Copy' },
  { value: 'paste', label: 'Paste' },
  { value: 'delete', label: 'Delete', danger: true },
];

const WITH_DISABLED: ContextMenuItem[] = [
  { value: 'undo', label: 'Undo', disabled: true },
  { value: 'copy', label: 'Copy' },
  { value: 'paste', label: 'Paste', disabled: true },
  { value: 'delete', label: 'Delete', danger: true },
];

function openMenu(items: ContextMenuItem[], onSelect?: (value: string) => void) {
  render(
    <ContextMenu items={items} onSelect={onSelect}>
      <div>Right-click me</div>
    </ContextMenu>,
  );
  fireEvent.contextMenu(screen.getByText('Right-click me'));
}

describe('ContextMenu', () => {
  it('opens on right-click and shows items', () => {
    openMenu(ITEMS);
    expect(screen.getAllByRole('menuitem')).toHaveLength(3);
  });

  it('selects an item on click and closes', async () => {
    const onSelect = vi.fn();
    openMenu(ITEMS, onSelect);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Paste' }));
    expect(onSelect).toHaveBeenCalledWith('paste');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('focuses the first enabled item when it opens', () => {
    openMenu(WITH_DISABLED);
    expect(screen.getByRole('menuitem', { name: 'Copy' })).toHaveFocus();
  });

  it('skips disabled items with ArrowDown and ArrowUp, wrapping at the ends', async () => {
    openMenu(WITH_DISABLED);
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Copy' })).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveFocus();
  });

  it('jumps to the first and last enabled items with Home and End', async () => {
    openMenu([...WITH_DISABLED, { value: 'share', label: 'Share', disabled: true }]);
    await userEvent.keyboard('{End}');
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveFocus();
    await userEvent.keyboard('{Home}');
    expect(screen.getByRole('menuitem', { name: 'Copy' })).toHaveFocus();
  });

  it.each(['{Enter}', '[Space]'])('activates the focused item with %s and closes', async (key) => {
    const onSelect = vi.fn();
    openMenu(WITH_DISABLED, onSelect);
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard(key);
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('delete');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('ignores clicks on a disabled item', async () => {
    const onSelect = vi.fn();
    openMenu(WITH_DISABLED, onSelect);
    const paste = screen.getByRole('menuitem', { name: 'Paste' });
    expect(paste).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(paste);
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('paints a disabled item with the disabled text colour, even a danger one', () => {
    openMenu([...WITH_DISABLED, { value: 'erase', label: 'Erase', danger: true, disabled: true }]);
    for (const name of ['Paste', 'Erase']) {
      const item = screen.getByRole('menuitem', { name });
      expect(item.style.color).toBe(cssVars.sys.color.text.disabled);
      expect(item.style.opacity).toBe('');
    }
    expect(screen.getByRole('menuitem', { name: 'Copy' }).style.color).toBe(
      cssVars.comp.contextMenu.text,
    );
  });

  it('closes on a pointer press outside the menu', async () => {
    openMenu(ITEMS);
    await userEvent.click(document.body);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('closes on Escape', async () => {
    openMenu(ITEMS);
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryAllByRole('menuitem')).toHaveLength(0);
  });

  it('sizes the panel from the comp.contextMenu.minWidth token', () => {
    openMenu(ITEMS);
    expect(screen.getByRole('menu').style.minWidth).toBe(tokens.comp.contextMenu.minWidth);
  });

  describe('placement', () => {
    beforeEach(stubViewport);
    afterEach(() => vi.restoreAllMocks());

    it('opens the menu with its top-left corner at the pointer', async () => {
      render(
        <ContextMenu items={ITEMS}>
          <div>Right-click me</div>
        </ContextMenu>,
      );
      fireEvent.contextMenu(screen.getByText('Right-click me'), { clientX: 240, clientY: 180 });
      await expectPanelAt(screen.getByRole('menu'), 240, 180);
    });
  });
});
