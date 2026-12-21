import { toPx } from '@ghds/core';
import { tokens } from '@ghds/tokens';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cssVars } from '../lib/cssVars.js';
import { scrollToOption } from '../lib/scrollToOption.js';
import { expectPanelAt, stubBox, stubViewport, TRIGGER_BOX, VIEWPORT } from '../test/floating.js';
import { stubMatchMedia } from '../test/matchMedia.js';
import { expectPlaceholderRuleInstalled, placeholderColorOf } from '../test/placeholder.js';
import { sketchPaints } from '../test/sketch.js';
import { Combobox, type ComboboxOption } from './Combobox.js';

// jsdom has no layout, so this file only checks when the list is asked to scroll.
vi.mock('../lib/scrollToOption.js', () => ({ scrollToOption: vi.fn() }));

const OPTIONS: ComboboxOption[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
];

/** The sketched box around the input. It has no role, so it is found from the input. */
function fieldBox(input: HTMLElement): HTMLElement {
  const box = input.parentElement;
  if (!box) throw new Error('the combobox input has no surrounding box');
  return box;
}

describe('Combobox', () => {
  it('renders a collapsed combobox input', () => {
    render(<Combobox options={OPTIONS} label="Fruit" />);
    const input = screen.getByRole('combobox', { name: 'Fruit' });
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(input).toHaveAttribute('aria-autocomplete', 'list');
  });

  it('opens and filters options as the user types', async () => {
    render(<Combobox options={OPTIONS} label="Fruit" />);
    const input = screen.getByRole('combobox', { name: 'Fruit' });
    await userEvent.type(input, 'ban');
    expect(input).toHaveAttribute('aria-expanded', 'true');
    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent('Banana');
  });

  it('ignores spaces around the query', async () => {
    render(<Combobox options={OPTIONS} label="Fruit" />);
    await userEvent.type(screen.getByRole('combobox', { name: 'Fruit' }), 'ban ');
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Banana']);
  });

  it('selects an option on click and fills the input', async () => {
    const onValueChange = vi.fn();
    render(<Combobox options={OPTIONS} label="Fruit" onValueChange={onValueChange} />);
    const input = screen.getByRole('combobox', { name: 'Fruit' });
    await userEvent.click(input);
    await userEvent.click(screen.getByRole('option', { name: 'Cherry' }));
    expect(onValueChange).toHaveBeenCalledWith('cherry');
    expect(input).toHaveValue('Cherry');
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('selects the highlighted option with the keyboard', async () => {
    const onValueChange = vi.fn();
    render(<Combobox options={OPTIONS} label="Fruit" onValueChange={onValueChange} />);
    const input = screen.getByRole('combobox', { name: 'Fruit' });
    input.focus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(onValueChange).toHaveBeenCalledWith('banana');
  });

  it('shows an empty message when nothing matches', async () => {
    render(<Combobox options={OPTIONS} label="Fruit" emptyMessage="Nothing found" />);
    await userEvent.type(screen.getByRole('combobox', { name: 'Fruit' }), 'zzz');
    expect(screen.getByText('Nothing found')).toBeInTheDocument();
  });

  it('sizes the field from the comp.combobox.field.minWidth token', () => {
    render(<Combobox options={OPTIONS} label="Fruit" />);
    expect(fieldBox(screen.getByRole('combobox', { name: 'Fruit' })).style.minWidth).toBe(
      tokens.comp.combobox.field.minWidth,
    );
  });

  describe('placeholder colour (GHD-108)', () => {
    it('paints the placeholder with the combobox placeholder token', () => {
      render(<Combobox options={OPTIONS} label="Fruit" placeholder="Search fruit" />);
      const input = screen.getByRole('combobox');
      expect(input).toHaveAttribute('data-ghds-placeholder', '');
      expect(placeholderColorOf(input)).toBe(cssVars.comp.combobox.text.placeholder);
      expectPlaceholderRuleInstalled();
    });
  });

  describe('disabled (GHD-110)', () => {
    it('paints the value and placeholder with comp.combobox.text.disabled', () => {
      render(<Combobox options={OPTIONS} label="Fruit" placeholder="Search fruit" disabled />);
      const input = screen.getByRole('combobox');
      expect(input.style.color).toBe(cssVars.comp.combobox.text.disabled);
      expect(placeholderColorOf(input)).toBe(cssVars.comp.combobox.text.disabled);
    });

    it('fills and outlines the field with the disabled tokens', () => {
      const { container } = render(<Combobox options={OPTIONS} label="Fruit" disabled />);
      const { fills, strokes } = sketchPaints(container);
      expect(fills).toContain(cssVars.comp.combobox.bg.disabled);
      expect(strokes).toContain(cssVars.comp.combobox.stroke.disabled);
      expect(fills).not.toContain(cssVars.comp.combobox.bg.default);
      expect(strokes).not.toContain(cssVars.comp.combobox.stroke.default);
    });

    it('uses the enabled tokens when not disabled', () => {
      const { container } = render(
        <Combobox options={OPTIONS} label="Fruit" placeholder="Search fruit" />,
      );
      const input = screen.getByRole('combobox');
      expect(input.style.color).toBe(cssVars.comp.combobox.text.value);
      const { fills, strokes } = sketchPaints(container);
      expect(fills).toContain(cssVars.comp.combobox.bg.default);
      expect(strokes).toContain(cssVars.comp.combobox.stroke.default);
    });

    it('switches to the enabled tokens when re-enabled at runtime', () => {
      const { rerender } = render(
        <Combobox options={OPTIONS} label="Fruit" placeholder="Search fruit" disabled />,
      );
      rerender(<Combobox options={OPTIONS} label="Fruit" placeholder="Search fruit" />);
      expect(placeholderColorOf(screen.getByRole('combobox'))).toBe(
        cssVars.comp.combobox.text.placeholder,
      );
    });
  });

  describe('disabling while open (GHD-110)', () => {
    it('closes the listbox when the combobox becomes disabled', async () => {
      const { rerender } = render(<Combobox options={OPTIONS} label="Fruit" />);
      const input = screen.getByRole('combobox', { name: 'Fruit' });
      await userEvent.click(input);
      expect(input).toHaveAttribute('aria-expanded', 'true');
      rerender(<Combobox options={OPTIONS} label="Fruit" disabled />);
      expect(input).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByRole('option', { name: 'Apple' })).toBeNull();
    });

    it('restores the selected label when disabled mid-search', async () => {
      const { rerender } = render(
        <Combobox options={OPTIONS} label="Fruit" defaultValue="apple" />,
      );
      const input = screen.getByRole('combobox', { name: 'Fruit' });
      await userEvent.clear(input);
      await userEvent.type(input, 'Ban');
      expect(input).toHaveValue('Ban');
      rerender(<Combobox options={OPTIONS} label="Fruit" defaultValue="apple" disabled />);
      expect(input).toHaveValue('Apple');
    });

    it('shows the full list again after re-enabling', async () => {
      const { rerender } = render(
        <Combobox options={OPTIONS} label="Fruit" defaultValue="apple" />,
      );
      const input = screen.getByRole('combobox', { name: 'Fruit' });
      await userEvent.clear(input);
      await userEvent.type(input, 'Ban');
      rerender(<Combobox options={OPTIONS} label="Fruit" defaultValue="apple" disabled />);
      rerender(<Combobox options={OPTIONS} label="Fruit" defaultValue="apple" />);
      await userEvent.click(input);
      expect(screen.getAllByRole('option')).toHaveLength(OPTIONS.length);
    });

    it('stays closed when re-enabled', async () => {
      const { rerender } = render(<Combobox options={OPTIONS} label="Fruit" />);
      const input = screen.getByRole('combobox', { name: 'Fruit' });
      await userEvent.click(input);
      rerender(<Combobox options={OPTIONS} label="Fruit" disabled />);
      rerender(<Combobox options={OPTIONS} label="Fruit" />);
      expect(input).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('text of the field (GHD-133)', () => {
    const fruit = () => screen.getByRole('combobox', { name: 'Fruit' });

    it('shows the label of the new value when the parent changes it', () => {
      const { rerender } = render(<Combobox options={OPTIONS} label="Fruit" value="apple" />);
      expect(fruit()).toHaveValue('Apple');
      rerender(<Combobox options={OPTIONS} label="Fruit" value="banana" />);
      expect(fruit()).toHaveValue('Banana');
    });

    it('is empty when the parent empties the value', () => {
      const { rerender } = render(<Combobox options={OPTIONS} label="Fruit" value="apple" />);
      rerender(<Combobox options={OPTIONS} label="Fruit" value="" />);
      expect(fruit()).toHaveValue('');
    });

    it('shows the selected label when the options load after the value', () => {
      const { rerender } = render(<Combobox options={[]} label="Fruit" value="banana" />);
      expect(fruit()).toHaveValue('');
      rerender(<Combobox options={OPTIONS} label="Fruit" value="banana" />);
      expect(fruit()).toHaveValue('Banana');
    });

    it('keeps what the user is typing, and shows the new label once the search closes', async () => {
      const { rerender } = render(<Combobox options={OPTIONS} label="Fruit" value="apple" />);
      await userEvent.clear(fruit());
      await userEvent.type(fruit(), 'ch');
      rerender(<Combobox options={OPTIONS} label="Fruit" value="banana" />);
      expect(fruit()).toHaveValue('ch');
      expect(screen.getAllByRole('option')).toHaveLength(1);
      await userEvent.keyboard('{Escape}');
      expect(fruit()).toHaveValue('Banana');
    });

    it('keeps the label of the value when the parent does not accept the choice', async () => {
      const onValueChange = vi.fn();
      render(
        <Combobox options={OPTIONS} label="Fruit" value="apple" onValueChange={onValueChange} />,
      );
      await userEvent.click(fruit());
      await userEvent.click(screen.getByRole('option', { name: 'Banana' }));
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('banana');
      expect(fruit()).toHaveValue('Apple');
    });
  });

  describe('reopening and closing with the keyboard (GHD-128)', () => {
    const highlighted = (input: HTMLElement) =>
      document.getElementById(input.getAttribute('aria-activedescendant') ?? '')?.textContent;

    /** Types to find `Banana` and picks it with Enter. */
    async function pickBanana(onValueChange?: (value: string) => void): Promise<HTMLElement> {
      render(<Combobox options={OPTIONS} label="Fruit" onValueChange={onValueChange} />);
      const input = screen.getByRole('combobox', { name: 'Fruit' });
      await userEvent.type(input, 'ban');
      await userEvent.keyboard('{Enter}');
      expect(input).toHaveValue('Banana');
      expect(input).toHaveAttribute('aria-expanded', 'false');
      return input;
    }

    it('starts from the selected option, so Enter keeps it', async () => {
      const onValueChange = vi.fn();
      const input = await pickBanana(onValueChange);
      await userEvent.keyboard('{ArrowDown}');
      expect(highlighted(input)).toBe('Banana');
      await userEvent.keyboard('{Enter}');
      expect(onValueChange).toHaveBeenLastCalledWith('banana');
      expect(input).toHaveValue('Banana');
    });

    it('starts from the selected option when a click opens the list', async () => {
      render(<Combobox options={OPTIONS} label="Fruit" defaultValue="cherry" />);
      const input = screen.getByRole('combobox', { name: 'Fruit' });
      await userEvent.click(input);
      expect(highlighted(input)).toBe('Cherry');
    });

    it('keeps the highlight when the open field is clicked again', async () => {
      render(<Combobox options={OPTIONS} label="Fruit" />);
      const input = screen.getByRole('combobox', { name: 'Fruit' });
      await userEvent.click(input);
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.click(input);
      expect(highlighted(input)).toBe('Banana');
    });

    it('starts from the first enabled option when the selected one is disabled', async () => {
      const options = OPTIONS.map((o) => ({ ...o, disabled: o.value !== 'cherry' }));
      render(<Combobox options={options} label="Fruit" defaultValue="banana" />);
      const input = screen.getByRole('combobox', { name: 'Fruit' });
      await userEvent.click(input);
      expect(highlighted(input)).toBe('Cherry');
    });

    it('highlights the first enabled match while typing', async () => {
      const options = [{ value: 'avocado', label: 'Avocado', disabled: true }, ...OPTIONS];
      render(<Combobox options={options} label="Fruit" />);
      const input = screen.getByRole('combobox', { name: 'Fruit' });
      await userEvent.type(input, 'a');
      expect(highlighted(input)).toBe('Apple');
    });

    it.each(['{Escape}', '{Tab}'])(
      'drops an unfinished search when closed with %s',
      async (key) => {
        const input = await pickBanana();
        await userEvent.keyboard('{Backspace}');
        expect(input).toHaveValue('Banan');
        await userEvent.keyboard(key);
        expect(input).toHaveAttribute('aria-expanded', 'false');
        expect(input).toHaveValue('Banana');
        await userEvent.click(input);
        expect(screen.getAllByRole('option')).toHaveLength(OPTIONS.length);
      },
    );

    it('highlights the first enabled match again when the options change', async () => {
      const avocado = { value: 'avocado', label: 'Avocado', disabled: true };
      const onValueChange = vi.fn();
      const { rerender } = render(
        <Combobox options={[avocado, ...OPTIONS]} label="Fruit" onValueChange={onValueChange} />,
      );
      const input = screen.getByRole('combobox', { name: 'Fruit' });
      await userEvent.type(input, 'a');
      rerender(
        <Combobox
          options={[{ value: 'apricot', label: 'Apricot' }]}
          label="Fruit"
          onValueChange={onValueChange}
        />,
      );
      expect(highlighted(input)).toBe('Apricot');
      await userEvent.keyboard('{Enter}');
      expect(onValueChange).toHaveBeenCalledWith('apricot');
    });

    it('keeps the highlight when the pointer crosses a disabled option', async () => {
      const options = OPTIONS.map((o) => ({ ...o, disabled: o.value === 'cherry' }));
      render(<Combobox options={options} label="Fruit" />);
      const input = screen.getByRole('combobox', { name: 'Fruit' });
      await userEvent.click(input);
      await userEvent.hover(screen.getByRole('option', { name: 'Banana' }));
      await userEvent.hover(screen.getByRole('option', { name: 'Cherry' }));
      expect(highlighted(input)).toBe('Banana');
    });

    it.each([{ isComposing: true }, { keyCode: 229 }])(
      'leaves Enter and Escape to the IME with %o (GHD-134)',
      async (composing) => {
        const onValueChange = vi.fn();
        render(<Combobox options={OPTIONS} label="Fruit" onValueChange={onValueChange} />);
        const input = screen.getByRole('combobox', { name: 'Fruit' });
        await userEvent.type(input, 'ban');
        // `true` means the default action, the IME's, was not prevented.
        expect(fireEvent.keyDown(input, { key: 'Enter', ...composing })).toBe(true);
        expect(fireEvent.keyDown(input, { key: 'Escape', ...composing })).toBe(true);
        expect(onValueChange).not.toHaveBeenCalled();
        expect(input).toHaveValue('ban');
        expect(input).toHaveAttribute('aria-expanded', 'true');
        await userEvent.keyboard('{Enter}');
        expect(onValueChange).toHaveBeenCalledExactlyOnceWith('banana');
      },
    );

    it('keeps the search when a Tab keydown does not move focus, as in an IME', async () => {
      render(<Combobox options={OPTIONS} label="Fruit" />);
      const input = screen.getByRole('combobox', { name: 'Fruit' });
      await userEvent.type(input, 'ban');
      fireEvent.keyDown(input, { key: 'Tab', isComposing: true });
      expect(input).toHaveValue('ban');
      expect(input).toHaveAttribute('aria-expanded', 'true');
    });

    it('keeps the list out of the Tab order, where a browser puts a scrollable box', () => {
      render(<Combobox options={OPTIONS} label="Fruit" />);
      expect(screen.getByRole('listbox', { hidden: true })).toHaveAttribute('tabindex', '-1');
    });

    it('keeps the search when the window loses focus', async () => {
      render(<Combobox options={OPTIONS} label="Fruit" />);
      const input = screen.getByRole('combobox', { name: 'Fruit' });
      await userEvent.type(input, 'ban');
      // The input is still `document.activeElement` while another window has focus.
      fireEvent.blur(input);
      expect(input).toHaveValue('ban');
      expect(input).toHaveAttribute('aria-expanded', 'true');
    });

    it('closes when the page moves focus elsewhere', async () => {
      render(
        <>
          <Combobox options={OPTIONS} label="Fruit" />
          <button type="button">Next</button>
        </>,
      );
      const input = screen.getByRole('combobox', { name: 'Fruit' });
      await userEvent.type(input, 'ban');
      act(() => screen.getByRole('button', { name: 'Next' }).focus());
      expect(input).toHaveAttribute('aria-expanded', 'false');
      expect(input).toHaveValue('');
    });

    it('stays open when the pointer presses the panel between options', async () => {
      render(<Combobox options={OPTIONS} label="Fruit" />);
      const input = screen.getByRole('combobox', { name: 'Fruit' });
      await userEvent.click(input);
      await userEvent.click(screen.getByRole('listbox', { name: 'Fruit' }));
      expect(input).toHaveFocus();
      expect(input).toHaveAttribute('aria-expanded', 'true');
    });

    it('closes and drops the search on a pointer press outside', async () => {
      render(<Combobox options={OPTIONS} label="Fruit" />);
      const input = screen.getByRole('combobox', { name: 'Fruit' });
      await userEvent.type(input, 'ban');
      // Only the pointerdown, so the input's blur handler is not what closes the list.
      fireEvent.pointerDown(document.body);
      expect(input).toHaveAttribute('aria-expanded', 'false');
      expect(input).toHaveValue('');
    });

    it('moves focus on when Tab closes the list', async () => {
      render(
        <>
          <Combobox options={OPTIONS} label="Fruit" />
          <button type="button">Next</button>
        </>,
      );
      await userEvent.click(screen.getByRole('combobox', { name: 'Fruit' }));
      await userEvent.keyboard('{Tab}');
      expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
    });
  });

  describe('listbox text', () => {
    it('paints the no-results message with comp.combobox.text.empty, without opacity', async () => {
      render(<Combobox options={OPTIONS} label="Fruit" emptyMessage="Nothing found" />);
      await userEvent.type(screen.getByRole('combobox', { name: 'Fruit' }), 'zzz');
      const message = screen.getByText('Nothing found');
      expect(message.style.color).toBe(cssVars.comp.combobox.text.empty);
      expect(message.style.opacity).toBe('');
    });

    it('paints a disabled option with comp.combobox.option.text.disabled, without opacity', async () => {
      render(
        <Combobox
          options={[...OPTIONS, { value: 'durian', label: 'Durian', disabled: true }]}
          label="Fruit"
        />,
      );
      await userEvent.click(screen.getByRole('combobox', { name: 'Fruit' }));
      const disabled = screen.getByRole('option', { name: 'Durian' });
      expect(disabled.style.color).toBe(cssVars.comp.combobox.option.text.disabled);
      expect(disabled.style.opacity).toBe('');
      const enabled = screen.getByRole('option', { name: 'Apple' });
      expect(enabled.style.color).toBe(cssVars.comp.combobox.text.value);
    });
  });

  // The Chromium story test checks what the user sees. These check the cases it
  // leaves out: normal mode, and a selected row that is disabled.
  describe('high contrast mode (GHD-137, GHD-142)', () => {
    afterEach(() => vi.unstubAllGlobals());

    const row = (name: string) => screen.getByRole('option', { name });

    it('rings the highlighted row in its label colour only in forced colors mode', async () => {
      const { unmount } = render(
        <Combobox options={OPTIONS} label="Fruit" defaultValue="banana" />,
      );
      await userEvent.click(screen.getByRole('combobox'));
      expect(row('Banana').style.outline).toContain('transparent');
      unmount();

      stubMatchMedia(true);
      render(<Combobox options={OPTIONS} label="Fruit" defaultValue="banana" />);
      await userEvent.click(screen.getByRole('combobox'));
      expect(row('Banana').style.outline).toContain('currentColor');
      await userEvent.keyboard('{ArrowDown}');
      expect(row('Cherry').style.outline).toContain('transparent');
      expect(row('Banana').style.outline).toBe('');
    });

    it('keeps its own colours on a selected row, unless the row is disabled', async () => {
      const { unmount } = render(
        <Combobox options={OPTIONS} label="Fruit" defaultValue="banana" />,
      );
      await userEvent.click(screen.getByRole('combobox'));
      expect(row('Banana').style.forcedColorAdjust).toBe('none');
      unmount();

      const options = OPTIONS.map((o) => ({ ...o, disabled: o.value === 'banana' }));
      render(<Combobox options={options} label="Fruit" defaultValue="banana" />);
      await userEvent.click(screen.getByRole('combobox'));
      expect(row('Banana').style.forcedColorAdjust).toBe('');
    });
  });

  it('scrolls to the highlighted option when the options change, not when the pointer moves (GHD-131)', async () => {
    const view = render(<Combobox options={OPTIONS} label="Fruit" />);
    await userEvent.click(screen.getByRole('combobox'));
    const idOf = (name: string) => screen.getByRole('option', { name }).id;
    vi.mocked(scrollToOption).mockClear();

    fireEvent.mouseMove(screen.getByRole('option', { name: 'Banana' }));
    view.rerender(<Combobox options={[...OPTIONS]} label="Fruit" />);
    expect(scrollToOption).not.toHaveBeenCalled();

    const changed = OPTIONS.map((o) => (o.label === 'Banana' ? { ...o, disabled: true } : o));
    view.rerender(<Combobox options={changed} label="Fruit" />);
    expect(scrollToOption).toHaveBeenLastCalledWith(expect.any(HTMLElement), idOf('Apple'));

    // A longer label can wrap and push its own row out of view.
    vi.mocked(scrollToOption).mockClear();
    view.rerender(
      <Combobox
        options={changed.map((o) => (o.label === 'Apple' ? { ...o, label: 'A long apple' } : o))}
        label="Fruit"
      />,
    );
    expect(scrollToOption).toHaveBeenCalled();
  });

  it('moves the highlight only when the pointer moves, not when a row comes under it (GHD-131)', async () => {
    render(<Combobox options={OPTIONS} label="Fruit" />);
    const input = screen.getByRole('combobox');
    await userEvent.click(input);
    const banana = screen.getByRole('option', { name: 'Banana' });
    fireEvent.mouseEnter(banana);
    expect(input).not.toHaveAttribute('aria-activedescendant', banana.id);
    fireEvent.mouseMove(banana);
    expect(input).toHaveAttribute('aria-activedescendant', banana.id);
  });

  describe('placement', () => {
    beforeEach(stubViewport);
    afterEach(() => vi.restoreAllMocks());

    async function openList() {
      render(<Combobox options={OPTIONS} label="Fruit" />);
      const input = screen.getByRole('combobox', { name: 'Fruit' });
      stubBox(fieldBox(input), TRIGGER_BOX);
      await userEvent.click(input);
      await userEvent.keyboard('{ArrowDown}');
      return screen.getByRole('listbox');
    }

    const top = TRIGGER_BOX.y + TRIGGER_BOX.height + toPx(tokens.sys.spacing.xs);

    it('opens the list below the field, sys.spacing.xs away', async () => {
      await expectPanelAt(await openList(), TRIGGER_BOX.x, top);
    });

    it('makes the list at least as wide as the field and no taller than the space below', async () => {
      const listbox = await openList();
      const spaceBelow = VIEWPORT.height - toPx(tokens.sys.spacing.sm) - top;
      await waitFor(() =>
        expect(listbox).toHaveStyle({
          minWidth: `${TRIGGER_BOX.width}px`,
          maxHeight: `${spaceBelow}px`,
        }),
      );
    });
  });
});
