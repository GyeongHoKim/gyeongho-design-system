import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { darkTheme, panelCloseButton, renderWithTheme } from '../test-utils.js';
import { lightTheme, type Theme } from '../theme/theme.js';
import { Combobox } from './Combobox.js';
import type { SelectOption } from './Select.js';

const OPTIONS: SelectOption[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
];

/** `#rrggbb` → the `rgb(r, g, b)` string jsdom reports for a computed colour. */
function rgb(hex: string): string {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}

/** Give the trigger a size so its sketch outline is drawn. */
function layout(testID: string) {
  act(() => {
    const node = screen.getByTestId(testID) as HTMLElement & {
      __reactLayoutHandler?: (e: unknown) => void;
    };
    node.__reactLayoutHandler?.({
      nativeEvent: { layout: { x: 0, y: 0, width: 200, height: 40 } },
    });
  });
}

/** Stroke colours of the paths in `svgs`. */
function strokesOf(svgs: Element[]): (string | null)[] {
  return svgs.flatMap((svg) =>
    Array.from(svg.querySelectorAll('path'))
      .map((p) => p.getAttribute('stroke'))
      .filter((stroke) => stroke !== null && stroke !== 'none'),
  );
}

/** The trigger's sketch outline: every SVG but the chevron. */
function outlineStrokes(testID: string): (string | null)[] {
  return strokesOf(
    Array.from(screen.getByTestId(testID).querySelectorAll('svg:not([viewBox="0 0 24 24"])')),
  );
}

/** The trigger's chevron icon, drawn in the 24×24 icon viewBox. */
function chevronStrokes(testID: string): (string | null)[] {
  return strokesOf(
    Array.from(screen.getByTestId(testID).querySelectorAll('svg[viewBox="0 0 24 24"]')),
  );
}

function triggerBg(testID: string): string {
  return getComputedStyle(screen.getByTestId(testID).firstElementChild as HTMLElement)
    .backgroundColor;
}

function colorOf(text: string): string {
  return getComputedStyle(screen.getByText(text)).color;
}

describe('Combobox', () => {
  it('renders a collapsed trigger with the placeholder', () => {
    renderWithTheme(
      <Combobox label="Fruit" options={OPTIONS} placeholder="Pick one" testID="cb" />,
    );
    expect(screen.getByTestId('cb')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('Pick one')).toBeInTheDocument();
  });

  it('opens and lists all options', () => {
    renderWithTheme(<Combobox label="Fruit" options={OPTIONS} testID="cb" />);
    fireEvent.click(screen.getByTestId('cb'));
    expect(screen.getByText('Apple')).toBeInTheDocument();
    expect(screen.getByText('Banana')).toBeInTheDocument();
    expect(screen.getByText('Cherry')).toBeInTheDocument();
  });

  it('filters options by the search query', () => {
    renderWithTheme(<Combobox label="Fruit" options={OPTIONS} testID="cb" />);
    fireEvent.click(screen.getByTestId('cb'));
    fireEvent.change(screen.getByTestId('cb-search'), { target: { value: 'ban' } });
    expect(screen.getByText('Banana')).toBeInTheDocument();
    expect(screen.queryByText('Apple')).toBeNull();
  });

  it('shows the empty text when nothing matches', () => {
    renderWithTheme(
      <Combobox label="Fruit" options={OPTIONS} emptyText="Nothing found" testID="cb" />,
    );
    fireEvent.click(screen.getByTestId('cb'));
    fireEvent.change(screen.getByTestId('cb-search'), { target: { value: 'zzz' } });
    expect(screen.getByText('Nothing found')).toBeInTheDocument();
  });

  it('selects an option and fires onValueChange (dark theme)', () => {
    const onValueChange = vi.fn();
    renderWithTheme(
      <Combobox label="Fruit" options={OPTIONS} onValueChange={onValueChange} testID="cb" />,
      darkTheme,
    );
    fireEvent.click(screen.getByTestId('cb'));
    fireEvent.click(screen.getByText('Cherry'));
    expect(onValueChange).toHaveBeenCalledWith('cherry');
  });

  describe('placeholder colour (GHD-108)', () => {
    const placeholderColor = (el: HTMLElement) =>
      el.style.getPropertyValue('--placeholderTextColor');

    it('paints the search placeholder with the combobox placeholder token', () => {
      renderWithTheme(<Combobox label="Fruit" options={OPTIONS} testID="cb" />);
      fireEvent.click(screen.getByTestId('cb'));
      expect(placeholderColor(screen.getByTestId('cb-search'))).toBe(
        lightTheme.colors.comboboxTextPlaceholder,
      );
    });
  });

  // The outline colour is too faint for an icon; Select uses its text colour.
  describe.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ] as const)('chevron colour, %s theme (GHD-132)', (_themeName, theme: Theme) => {
    it.each([
      ['no value', false, undefined, theme.colors.comboboxTextValue],
      ['a value', false, 'banana', theme.colors.comboboxTextValue],
      ['no value', true, undefined, theme.colors.comboboxTextDisabled],
      ['a value', true, 'banana', theme.colors.comboboxTextDisabled],
    ])('uses the text colour with %s (disabled: %s)', (_name, disabled, value, color) => {
      renderWithTheme(
        <Combobox label="Fruit" options={OPTIONS} value={value} disabled={disabled} testID="cb" />,
        theme,
      );
      expect(new Set(chevronStrokes('cb'))).toEqual(new Set([color]));
    });
  });

  // React and Web Components show a disabled combobox with the disabled tokens,
  // like the RN Input and Select; the RN trigger looked enabled before.
  describe('disabled (GHD-110)', () => {
    it.each([
      ['light', lightTheme],
      ['dark', darkTheme],
    ] as const)(
      'fills and outlines the trigger with the disabled tokens (%s)',
      (_name, theme: Theme) => {
        renderWithTheme(
          <Combobox label="Fruit" options={OPTIONS} placeholder="Pick one" testID="cb" disabled />,
          theme,
        );
        layout('cb');
        expect(triggerBg('cb')).toBe(rgb(theme.colors.comboboxBgDisabled));
        const outline = outlineStrokes('cb');
        expect(outline.length).toBeGreaterThan(0);
        expect(new Set(outline)).toEqual(new Set([theme.colors.comboboxStrokeDisabled]));
      },
    );

    it('paints the placeholder with comboboxTextDisabled', () => {
      renderWithTheme(
        <Combobox label="Fruit" options={OPTIONS} placeholder="Pick one" testID="cb" disabled />,
      );
      expect(colorOf('Pick one')).toBe(rgb(lightTheme.colors.comboboxTextDisabled));
    });

    it('paints the selected value with comboboxTextDisabled', () => {
      renderWithTheme(
        <Combobox label="Fruit" options={OPTIONS} value="banana" testID="cb" disabled />,
      );
      expect(colorOf('Banana')).toBe(rgb(lightTheme.colors.comboboxTextDisabled));
    });

    it('uses the enabled tokens when not disabled', () => {
      renderWithTheme(
        <Combobox label="Fruit" options={OPTIONS} placeholder="Pick one" testID="cb" />,
      );
      layout('cb');
      expect(triggerBg('cb')).toBe(rgb(lightTheme.colors.comboboxBgDefault));
      const outline = outlineStrokes('cb');
      expect(outline.length).toBeGreaterThan(0);
      expect(new Set(outline)).toEqual(new Set([lightTheme.colors.comboboxStrokeDefault]));
      expect(colorOf('Pick one')).toBe(rgb(lightTheme.colors.comboboxTextPlaceholder));
    });

    it('paints an enabled selected value with comboboxTextValue', () => {
      renderWithTheme(<Combobox label="Fruit" options={OPTIONS} value="banana" testID="cb" />);
      expect(colorOf('Banana')).toBe(rgb(lightTheme.colors.comboboxTextValue));
    });
  });

  describe('disabling while open (GHD-110)', () => {
    it('closes the panel when the combobox becomes disabled', () => {
      const { rerender } = renderWithTheme(
        <Combobox label="Fruit" options={OPTIONS} testID="cb" />,
      );
      fireEvent.click(screen.getByTestId('cb'));
      expect(screen.getByTestId('cb')).toHaveAttribute('aria-expanded', 'true');
      rerender(<Combobox label="Fruit" options={OPTIONS} testID="cb" disabled />);
      expect(screen.getByTestId('cb')).toHaveAttribute('aria-expanded', 'false');
    });

    it('removes the options at once, so none can be chosen', () => {
      const { rerender } = renderWithTheme(
        <Combobox label="Fruit" options={OPTIONS} testID="cb" />,
      );
      fireEvent.click(screen.getByTestId('cb'));
      expect(screen.getByRole('option', { name: 'Banana' })).toBeInTheDocument();
      rerender(<Combobox label="Fruit" options={OPTIONS} testID="cb" disabled />);
      // The panel has no fade (GHD-113), so its options leave with it.
      expect(screen.queryByRole('option')).toBeNull();
    });
  });

  describe('listbox text', () => {
    it('paints the empty text with comboboxTextEmpty', () => {
      renderWithTheme(
        <Combobox label="Fruit" options={OPTIONS} emptyText="Nothing found" testID="cb" />,
      );
      fireEvent.click(screen.getByTestId('cb'));
      fireEvent.change(screen.getByTestId('cb-search'), { target: { value: 'zzz' } });
      expect(colorOf('Nothing found')).toBe(rgb(lightTheme.colors.comboboxTextEmpty));
    });

    it('paints a disabled option with comboboxOptionTextDisabled', () => {
      renderWithTheme(
        <Combobox
          label="Fruit"
          options={[...OPTIONS, { value: 'durian', label: 'Durian', disabled: true }]}
          testID="cb"
        />,
      );
      fireEvent.click(screen.getByTestId('cb'));
      expect(colorOf('Durian')).toBe(rgb(lightTheme.colors.comboboxOptionTextDisabled));
      expect(colorOf('Apple')).toBe(rgb(lightTheme.colors.comboboxTextValue));
    });
  });

  describe('panel accessibility (GHD-113)', () => {
    it('lists the options as a listbox named by the label, like React and Web Components', () => {
      renderWithTheme(<Combobox label="Fruit" options={OPTIONS} value="banana" testID="cb" />);
      fireEvent.click(screen.getByRole('combobox', { name: 'Fruit' }));
      const listbox = screen.getByRole('listbox', { name: 'Fruit' });
      expect(screen.queryByRole('menu')).toBeNull();
      expect(screen.queryByRole('menuitem')).toBeNull();
      const banana = screen.getByRole('option', { name: 'Banana' });
      expect(listbox).toContainElement(banana);
      expect(banana).toHaveAttribute('aria-selected', 'true');
      expect(screen.getByRole('option', { name: 'Apple' })).toHaveAttribute(
        'aria-selected',
        'false',
      );
    });

    it('marks a disabled option with aria-disabled', () => {
      renderWithTheme(
        <Combobox
          label="Fruit"
          options={[...OPTIONS, { value: 'durian', label: 'Durian', disabled: true }]}
          testID="cb"
        />,
      );
      fireEvent.click(screen.getByRole('combobox', { name: 'Fruit' }));
      expect(screen.getByRole('option', { name: 'Durian' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    });

    it('names the panel dialog with the label', async () => {
      renderWithTheme(<Combobox label="Fruit" options={OPTIONS} testID="cb" />);
      fireEvent.click(screen.getByRole('combobox', { name: 'Fruit' }));
      // react-native-web adds the dialog role once the Modal becomes active.
      expect(await screen.findByRole('dialog', { name: 'Fruit' })).toBeInTheDocument();
    });

    it('points the expanded trigger at the listbox with aria-controls', () => {
      renderWithTheme(<Combobox label="Fruit" options={OPTIONS} testID="cb" />);
      const trigger = screen.getByRole('combobox', { name: 'Fruit' });
      expect(trigger).not.toHaveAttribute('aria-controls');
      fireEvent.click(trigger);
      const id = screen.getByRole('listbox').getAttribute('id');
      expect(id).toBeTruthy();
      expect(trigger).toHaveAttribute('aria-controls', id);
    });

    // The trap focuses any element whose `focus()` succeeds, including one with
    // `tabindex="-1"`, so the scrim has no tabindex at all on the web, where
    // Escape closes the panel. iOS and Android keep a "Close" button; see
    // `scrim.test.ts` (GHD-119).
    it('keeps the scrim out of focus on the web', async () => {
      renderWithTheme(<Combobox label="Fruit" options={OPTIONS} testID="cb" />);
      fireEvent.click(screen.getByRole('combobox', { name: 'Fruit' }));
      await screen.findByRole('dialog', { name: 'Fruit' });
      const scrim = screen.getByTestId('cb-scrim');
      expect(scrim).not.toHaveAttribute('tabindex');
      expect(scrim).not.toHaveAttribute('role', 'button');
      expect(scrim).not.toHaveAttribute('aria-label');
      expect(screen.getByRole('textbox')).toHaveFocus();
    });

    // react-native-web gives a disabled Pressable `tabindex="-1"`, which the
    // trap can still focus.
    it('skips a disabled last option when Shift+Tab wraps around the panel', async () => {
      renderWithTheme(
        <Combobox
          label="Fruit"
          options={[...OPTIONS, { value: 'durian', label: 'Durian', disabled: true }]}
          testID="cb"
        />,
      );
      fireEvent.click(screen.getByRole('combobox', { name: 'Fruit' }));
      const trap = (await screen.findByRole('dialog', { name: 'Fruit' })).parentElement;
      const leading = trap?.previousElementSibling;
      if (!(leading instanceof HTMLElement)) {
        throw new Error('focus trap bracket not found');
      }
      // Shift+Tab from the search field focuses the trap's leading bracket, and
      // the trap moves focus to the last element in the panel it can focus: the
      // panel's Close button, after the options (GHD-120), never a disabled one.
      expect(screen.getByRole('option', { name: 'Durian' })).not.toHaveAttribute('tabindex');
      expect(screen.getByRole('textbox')).toHaveFocus();
      act(() => leading.focus());
      expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    });

    it('moves focus to the search field when Tab wraps around the panel', async () => {
      renderWithTheme(<Combobox label="Fruit" options={OPTIONS} testID="cb" />);
      fireEvent.click(screen.getByRole('combobox', { name: 'Fruit' }));
      const trap = (await screen.findByRole('dialog', { name: 'Fruit' })).parentElement;
      const trailing = trap?.nextElementSibling;
      if (!(trailing instanceof HTMLElement)) {
        throw new Error('focus trap bracket not found');
      }
      // Tab past the last option focuses the trap's trailing bracket, and the
      // trap moves focus to the first element in the panel it can focus.
      act(() => screen.getByRole('option', { name: 'Cherry' }).focus());
      act(() => trailing.focus());
      expect(screen.getByRole('textbox')).toHaveFocus();
    });

    it('removes the panel as soon as an option is chosen, like Select', () => {
      renderWithTheme(<Combobox label="Fruit" options={OPTIONS} testID="cb" />);
      fireEvent.click(screen.getByRole('combobox', { name: 'Fruit' }));
      fireEvent.click(screen.getByRole('option', { name: 'Banana' }));
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(document.querySelector('[aria-modal]')).toBeNull();
    });
  });
});

// react-native-web's Modal focus trap returns the focus, when it unmounts, to
// the element focused when it mounted. The search box used to take the focus
// first (`autoFocus`), so the trap remembered the box, which closes with the
// panel, and the focus fell to `body` (GHD-122).
describe('Combobox focus on the web (GHD-122)', () => {
  const openFromTrigger = () => {
    renderWithTheme(<Combobox label="Fruit" options={OPTIONS} testID="cb" />);
    const trigger = screen.getByTestId('cb');
    act(() => trigger.focus());
    fireEvent.click(trigger);
    return trigger;
  };

  // Touch screen readers have no Escape key, and on the web the scrim takes
  // no focus. A listbox holds only options, so the button is outside it.
  it('has a Close button in the panel that returns the focus to the trigger (GHD-120)', async () => {
    const trigger = openFromTrigger();
    const close = await panelCloseButton('Close');
    expect(screen.getByRole('listbox')).not.toContainElement(close);
    fireEvent.click(close);
    expect(screen.queryByTestId('cb-search')).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it('focuses the search box when it opens', () => {
    openFromTrigger();
    expect(screen.getByTestId('cb-search')).toHaveFocus();
  });

  it('returns the focus to the trigger when Escape closes it', () => {
    const trigger = openFromTrigger();
    fireEvent.keyUp(document, { key: 'Escape' });
    expect(screen.queryByTestId('cb-search')).toBeNull();
    expect(trigger).toHaveFocus();
  });

  // Safari does not focus a button on click, and `element.click()` never does.
  it('returns the focus to the trigger even when opening did not focus it', () => {
    renderWithTheme(<Combobox label="Fruit" options={OPTIONS} testID="cb" />);
    const trigger = screen.getByTestId('cb');
    fireEvent.click(trigger);
    fireEvent.keyUp(document, { key: 'Escape' });
    expect(trigger).toHaveFocus();
  });

  it('returns the focus to the trigger when the scrim closes it', () => {
    const trigger = openFromTrigger();
    fireEvent.click(screen.getByTestId('cb-scrim'));
    expect(trigger).toHaveFocus();
  });

  it('returns the focus to the trigger when an option is chosen', () => {
    const trigger = openFromTrigger();
    fireEvent.click(screen.getAllByRole('option')[0] as HTMLElement);
    expect(trigger).toHaveFocus();
  });
});
