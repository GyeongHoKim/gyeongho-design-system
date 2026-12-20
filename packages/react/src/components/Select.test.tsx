import { tokens } from '@ghds/tokens';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cssVars } from '../lib/cssVars.js';
import { toPx } from '../lib/units.js';
import { expectPanelAt, stubBox, stubViewport, TRIGGER_BOX, VIEWPORT } from '../test/floating.js';
import { stubMatchMedia } from '../test/matchMedia.js';
import { Select, SelectOption } from './Select.js';

function Fruits(props: Partial<ComponentProps<typeof Select>> = {}) {
  return (
    <Select label="Fruit" placeholder="Choose a fruit" {...props}>
      <SelectOption value="apple">Apple</SelectOption>
      <SelectOption value="banana">Banana</SelectOption>
      <SelectOption value="cherry" disabled>
        Cherry
      </SelectOption>
      <SelectOption value="date">Date</SelectOption>
    </Select>
  );
}

describe('Select', () => {
  it('associates the label with the trigger', () => {
    render(<Fruits />);
    expect(screen.getByRole('combobox', { name: 'Fruit' })).toBeInTheDocument();
  });

  it('shows the placeholder when nothing is selected', () => {
    render(<Fruits />);
    expect(screen.getByRole('combobox')).toHaveTextContent('Choose a fruit');
  });

  describe('placeholder colour (GHD-115)', () => {
    const colorOf = (text: string) =>
      getComputedStyle(within(screen.getByRole('combobox')).getByText(text)).color;

    it.each([
      [false, cssVars.comp.select.trigger.text.placeholder],
      [true, cssVars.comp.select.trigger.text.disabled],
    ])('paints the placeholder with its token (disabled: %s)', (disabled, color) => {
      render(<Fruits disabled={disabled} />);
      expect(colorOf('Choose a fruit')).toBe(color);
    });

    it.each([
      [false, cssVars.comp.select.trigger.text.default],
      [true, cssVars.comp.select.trigger.text.disabled],
    ])('paints the selected value with the text token (disabled: %s)', (disabled, color) => {
      render(<Fruits defaultValue="banana" disabled={disabled} />);
      expect(colorOf('Banana')).toBe(color);
    });
  });

  it('opens the listbox on click and closes it on option click, calling onValueChange', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Fruits onValueChange={onValueChange} />);
    const trigger = screen.getByRole('combobox');

    await user.click(trigger);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    await user.click(screen.getByRole('option', { name: 'Banana' }));
    expect(onValueChange).toHaveBeenCalledWith('banana');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveTextContent('Banana');
  });

  it('does not call onValueChange when a disabled option is clicked', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Fruits onValueChange={onValueChange} />);
    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByRole('option', { name: 'Cherry' }));
    expect(onValueChange).not.toHaveBeenCalled();
    // Clicking a disabled option does not close the panel either.
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('reflects a controlled value without self-updating on selection', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Fruits value="apple" onValueChange={onValueChange} />);
    const trigger = screen.getByRole('combobox');
    expect(trigger).toHaveTextContent('Apple');

    await user.click(trigger);
    await user.click(screen.getByRole('option', { name: 'Banana' }));
    expect(onValueChange).toHaveBeenCalledWith('banana');
    // Parent never updated `value`, so the trigger still shows the old selection.
    expect(trigger).toHaveTextContent('Apple');
  });

  it('opens and highlights the first option on ArrowDown, then moves the highlight', async () => {
    const user = userEvent.setup();
    render(<Fruits />);
    const trigger = screen.getByRole('combobox');
    trigger.focus();

    await user.keyboard('{ArrowDown}');
    expect(trigger).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'Apple' }).id,
    );

    await user.keyboard('{ArrowDown}');
    expect(trigger).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'Banana' }).id,
    );
  });

  it('skips disabled options when moving the highlight', async () => {
    const user = userEvent.setup();
    render(<Fruits />);
    const trigger = screen.getByRole('combobox');
    trigger.focus();
    await user.keyboard('{ArrowDown}'); // Apple
    await user.keyboard('{ArrowDown}'); // Banana
    await user.keyboard('{ArrowDown}'); // Cherry is disabled, should skip to Date
    expect(trigger).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'Date' }).id,
    );
  });

  it('jumps to the first/last enabled option on Home/End', async () => {
    const user = userEvent.setup();
    render(<Fruits />);
    const trigger = screen.getByRole('combobox');
    trigger.focus();
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{End}');
    expect(trigger).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'Date' }).id,
    );
    await user.keyboard('{Home}');
    expect(trigger).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'Apple' }).id,
    );
  });

  it('selects the highlighted option on Enter and returns focus to the trigger', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Fruits onValueChange={onValueChange} />);
    const trigger = screen.getByRole('combobox');
    trigger.focus();
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(onValueChange).toHaveBeenCalledWith('banana');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('closes on Escape without selecting, keeping focus on the trigger', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Fruits onValueChange={onValueChange} />);
    const trigger = screen.getByRole('combobox');
    trigger.focus();
    await user.keyboard('{ArrowDown}{Escape}');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('jumps to a matching option via typeahead', async () => {
    const user = userEvent.setup();
    render(<Fruits />);
    const trigger = screen.getByRole('combobox');
    trigger.focus();
    await user.keyboard('{ArrowDown}'); // open, highlight Apple
    await user.keyboard('da'); // typeahead -> Date
    expect(trigger).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'Date' }).id,
    );
  });

  describe('typeahead', () => {
    afterEach(() => vi.useRealTimers());

    const highlighted = () => {
      const id = screen.getByRole('combobox').getAttribute('aria-activedescendant');
      return document.getElementById(id ?? '')?.textContent;
    };

    it('starts a new search after 500ms without a key press', () => {
      vi.useFakeTimers();
      render(<Fruits />);
      const trigger = screen.getByRole('combobox');
      const type = (key: string) => fireEvent.keyDown(trigger, { key });
      const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
      type('d');
      expect(highlighted()).toBe('Date');
      wait(499);
      // "db" matches nothing, so the highlight stays put.
      type('b');
      expect(highlighted()).toBe('Date');
      wait(500);
      type('b');
      expect(highlighted()).toBe('Banana');
    });

    it.each([
      ['b', 'an option whose label is not plain text'],
      ['c', 'a disabled option'],
    ])('keeps the highlight when "%s" matches only %s', async (key) => {
      const user = userEvent.setup();
      render(
        <Select label="Fruit">
          <SelectOption value="apple">Apple</SelectOption>
          <SelectOption value="banana">
            <span>Banana</span>
          </SelectOption>
          <SelectOption value="cherry" disabled>
            Cherry
          </SelectOption>
        </Select>,
      );
      screen.getByRole('combobox').focus();
      await user.keyboard('{ArrowDown}');
      await user.keyboard(key);
      expect(highlighted()).toBe('Apple');
    });
  });

  it('closes when clicking outside the trigger and panel', async () => {
    const user = userEvent.setup();
    render(
      <div>
        <Fruits />
        <button type="button">Outside</button>
      </div>,
    );
    await user.click(screen.getByRole('combobox'));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Outside' }));
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('does not open when disabled', async () => {
    const user = userEvent.setup();
    render(<Fruits disabled />);
    const trigger = screen.getByRole('combobox');
    expect(trigger).toBeDisabled();
    await user.click(trigger);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  describe('a list that scrolls (GHD-131)', () => {
    it('is not a Tab stop, and pressing it keeps focus on the trigger', async () => {
      render(<Fruits />);
      await userEvent.click(screen.getByRole('combobox'));
      const list = screen.getByRole('listbox');
      expect(list).toHaveAttribute('tabindex', '-1');
      expect(fireEvent.mouseDown(list)).toBe(false);
    });

    it('starts from the selected option when opened again after leaving without choosing', async () => {
      render(<Fruits defaultValue="banana" />);
      const trigger = screen.getByRole('combobox');
      await userEvent.click(trigger);
      await userEvent.keyboard('{End}{Escape}');
      await userEvent.click(trigger);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(trigger).not.toHaveAttribute('aria-activedescendant');
      await userEvent.keyboard('{ArrowDown}');
      expect(trigger).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: 'Banana' }).id,
      );
    });

    it.each(['{Enter}', ' '])('closes with key "%s" when opened again by a click', async (key) => {
      render(<Fruits />);
      const trigger = screen.getByRole('combobox');
      await userEvent.click(trigger);
      await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
      expect(trigger).toHaveTextContent('Banana');
      await userEvent.click(trigger);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await userEvent.keyboard(key);
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger).toHaveTextContent('Banana');
    });

    it('moves the highlight only when the pointer moves, not when a row comes under it', async () => {
      render(<Fruits />);
      const trigger = screen.getByRole('combobox');
      trigger.focus();
      await userEvent.keyboard('{ArrowDown}');
      const banana = screen.getByRole('option', { name: 'Banana' });
      fireEvent.mouseEnter(banana);
      expect(trigger).not.toHaveAttribute('aria-activedescendant', banana.id);
      fireEvent.mouseMove(banana);
      expect(trigger).toHaveAttribute('aria-activedescendant', banana.id);
    });
  });

  describe('disabling while open (GHD-145)', () => {
    it('closes the list, so no option can be chosen', async () => {
      const { rerender } = render(<Fruits />);
      await userEvent.click(screen.getByRole('combobox'));
      expect(screen.getByRole('option', { name: 'Banana' })).toBeInTheDocument();
      rerender(<Fruits disabled />);
      expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByRole('option')).toBeNull();
    });

    // The disabled state can arrive while a click is on its way to the option.
    it('ignores an option clicked as the field becomes disabled', async () => {
      const onValueChange = vi.fn();
      const { rerender } = render(<Fruits onValueChange={onValueChange} />);
      await userEvent.click(screen.getByRole('combobox'));
      const banana = screen.getByRole('option', { name: 'Banana' });
      document.addEventListener(
        'click',
        () => rerender(<Fruits onValueChange={onValueChange} disabled />),
        {
          capture: true,
          once: true,
        },
      );
      // Not `fireEvent`: it would hold the disabled render back until the click is over.
      banana.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('stays closed when re-enabled', async () => {
      const { rerender } = render(<Fruits />);
      await userEvent.click(screen.getByRole('combobox'));
      rerender(<Fruits disabled />);
      rerender(<Fruits />);
      expect(screen.queryByRole('option')).toBeNull();
      await userEvent.click(screen.getByRole('combobox'));
      expect(screen.getByRole('option', { name: 'Banana' })).toBeInTheDocument();
    });
  });

  // The Chromium story test checks what the user sees. These check the cases it
  // leaves out: normal mode, and rows that are disabled.
  describe('high contrast mode (GHD-137, GHD-142)', () => {
    afterEach(() => vi.unstubAllGlobals());

    const row = (name: string) => screen.getByRole('option', { name });

    it('rings the highlighted row in its label colour only in forced colors mode', async () => {
      const { unmount } = render(<Fruits defaultValue="banana" />);
      screen.getByRole('combobox').focus();
      await userEvent.keyboard('{ArrowDown}');
      expect(row('Banana').style.outline).toContain('transparent');
      unmount();

      stubMatchMedia(true);
      render(<Fruits defaultValue="banana" />);
      screen.getByRole('combobox').focus();
      await userEvent.keyboard('{ArrowDown}');
      expect(row('Banana').style.outline).toContain('currentColor');
      await userEvent.keyboard('{ArrowDown}');
      expect(row('Date').style.outline).toContain('transparent');
      expect(row('Banana').style.outline).toBe('');
    });

    it('keeps its own colours on a selected row, unless the row is disabled', async () => {
      const { unmount } = render(<Fruits defaultValue="banana" />);
      await userEvent.click(screen.getByRole('combobox'));
      expect(row('Banana').style.forcedColorAdjust).toBe('none');
      unmount();

      render(<Fruits defaultValue="cherry" />);
      await userEvent.click(screen.getByRole('combobox'));
      expect(row('Cherry').style.forcedColorAdjust).toBe('');
    });

    it('drops the ring when the highlighted row becomes disabled', async () => {
      const ui = (bananaDisabled: boolean) => (
        <Select label="Fruit">
          <SelectOption value="apple">Apple</SelectOption>
          <SelectOption value="banana" disabled={bananaDisabled}>
            Banana
          </SelectOption>
        </Select>
      );
      const { rerender } = render(ui(false));
      await userEvent.click(screen.getByRole('combobox'));
      fireEvent.mouseMove(row('Banana'));
      expect(row('Banana').style.outline).not.toBe('');
      rerender(ui(true));
      expect(row('Banana').style.outline).toBe('');
    });
  });

  describe('placement', () => {
    beforeEach(stubViewport);
    afterEach(() => vi.restoreAllMocks());

    it('opens the list below the trigger, comp.select.panel.offset away', async () => {
      render(<Fruits />);
      const trigger = screen.getByRole('combobox');
      stubBox(trigger, TRIGGER_BOX);
      await userEvent.click(trigger);
      const { x, y, height } = TRIGGER_BOX;
      await expectPanelAt(
        screen.getByRole('listbox'),
        x,
        y + height + toPx(tokens.comp.select.panel.offset),
      );
    });

    it('makes the list at least as wide as the trigger and no taller than the space below', async () => {
      render(<Fruits />);
      const trigger = screen.getByRole('combobox');
      stubBox(trigger, TRIGGER_BOX);
      await userEvent.click(trigger);
      const listbox = screen.getByRole('listbox');
      const { y, width, height } = TRIGGER_BOX;
      const top = y + height + toPx(tokens.comp.select.panel.offset);
      const spaceBelow = VIEWPORT.height - toPx(tokens.sys.spacing.sm) - top;
      await waitFor(() =>
        expect(listbox).toHaveStyle({ minWidth: `${width}px`, maxHeight: `${spaceBelow}px` }),
      );
    });
  });
});
