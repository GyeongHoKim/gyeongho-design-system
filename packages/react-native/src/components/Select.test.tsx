import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { type ReactElement, StrictMode } from 'react';
import { Modal } from 'react-native';
import { describe, expect, it, vi } from 'vitest';
import { renderWithTheme } from '../test-utils.js';
import { Select, type SelectOption } from './Select.js';

const FRUIT_OPTIONS: SelectOption[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry', disabled: true },
];

// `measureInWindow` (react-native-web) resolves via a macrotask (`setTimeout`),
// not synchronously — poll for the resulting state update instead of racing a
// single fixed-delay timer against it.
async function waitForOpen(trigger: HTMLElement): Promise<void> {
  await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
}

describe('Select', () => {
  it('renders its label with the combobox role', () => {
    renderWithTheme(<Select label="Fruit" options={FRUIT_OPTIONS} placeholder="Choose a fruit" />);
    expect(screen.getByRole('combobox', { name: 'Fruit' })).toBeInTheDocument();
  });

  it('shows the placeholder when nothing is selected', () => {
    renderWithTheme(<Select label="Fruit" options={FRUIT_OPTIONS} placeholder="Choose a fruit" />);
    expect(screen.getByRole('combobox')).toHaveTextContent('Choose a fruit');
  });

  it('opens the panel on press and selects an option, calling onValueChange', async () => {
    const onValueChange = vi.fn();
    renderWithTheme(<Select label="Fruit" options={FRUIT_OPTIONS} onValueChange={onValueChange} />);
    const trigger = screen.getByRole('combobox');
    fireEvent.click(trigger);
    await waitForOpen(trigger);

    fireEvent.click(screen.getByRole('option', { name: 'Banana' }));

    expect(onValueChange).toHaveBeenCalledWith('banana');
  });

  it('does not select a disabled option', async () => {
    const onValueChange = vi.fn();
    renderWithTheme(<Select label="Fruit" options={FRUIT_OPTIONS} onValueChange={onValueChange} />);
    const trigger = screen.getByRole('combobox');
    fireEvent.click(trigger);
    await waitForOpen(trigger);
    fireEvent.click(screen.getByRole('option', { name: 'Cherry' }));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('does not open when disabled', async () => {
    renderWithTheme(<Select label="Fruit" options={FRUIT_OPTIONS} disabled />);
    const trigger = screen.getByRole('combobox');
    fireEvent.click(trigger);
    // No macrotask ever fires `setOpen(true)` here (handleOpen bails out
    // early when disabled), so there's nothing to await — assert immediately.
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows the selected option label on the trigger', () => {
    renderWithTheme(<Select label="Fruit" options={FRUIT_OPTIONS} value="banana" />);
    expect(screen.getByRole('combobox')).toHaveTextContent('Banana');
  });

  it('closes the panel when pressing the scrim outside it', async () => {
    renderWithTheme(<Select label="Fruit" options={FRUIT_OPTIONS} testID="fruit-select" />);
    const trigger = screen.getByRole('combobox');
    fireEvent.click(trigger);
    await waitForOpen(trigger);

    fireEvent.click(screen.getByTestId('fruit-select-scrim'));
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('updates the trigger stroke color on focus and blur', () => {
    const { container } = renderWithTheme(
      <Select label="Fruit" options={FRUIT_OPTIONS} testID="fruit-select" />,
    );
    const trigger = screen.getByRole('combobox');
    const strokePath = () => container.querySelector('path[stroke]');

    const defaultStroke = strokePath()?.getAttribute('stroke');
    fireEvent.focus(trigger);
    expect(strokePath()?.getAttribute('stroke')).not.toBe(defaultStroke);
    fireEvent.blur(trigger);
    expect(strokePath()?.getAttribute('stroke')).toBe(defaultStroke);
  });

  describe('panel accessibility (GHD-113)', () => {
    it('lists the options as a listbox named by the label, like React and Web Components', async () => {
      renderWithTheme(<Select label="Fruit" options={FRUIT_OPTIONS} value="banana" />);
      const trigger = screen.getByRole('combobox');
      fireEvent.click(trigger);
      await waitForOpen(trigger);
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
      expect(screen.getByRole('option', { name: 'Cherry' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    });

    it('names the panel dialog with the label', async () => {
      renderWithTheme(<Select label="Fruit" options={FRUIT_OPTIONS} />);
      const trigger = screen.getByRole('combobox');
      fireEvent.click(trigger);
      await waitForOpen(trigger);
      // react-native-web adds the dialog role once the Modal becomes active.
      expect(await screen.findByRole('dialog', { name: 'Fruit' })).toBeInTheDocument();
    });

    it('points the expanded trigger at the listbox with aria-controls', async () => {
      renderWithTheme(<Select label="Fruit" options={FRUIT_OPTIONS} />);
      const trigger = screen.getByRole('combobox');
      expect(trigger).not.toHaveAttribute('aria-controls');
      fireEvent.click(trigger);
      await waitForOpen(trigger);
      const id = screen.getByRole('listbox').getAttribute('id');
      expect(id).toBeTruthy();
      expect(trigger).toHaveAttribute('aria-controls', id);
    });
  });

  // react-native-web's Modal focus trap focuses the first focusable element in
  // the panel, which was the full-viewport scrim (GHD-119). React and Web
  // Components highlight the selected option, or the first enabled one, when
  // the panel opens.
  describe('focus on open (GHD-119)', () => {
    async function openSelect(
      options: SelectOption[],
      value?: string,
      wrap: (ui: ReactElement) => ReactElement = (ui) => ui,
    ): Promise<void> {
      renderWithTheme(wrap(<Select label="Fruit" options={options} value={value} testID="fs" />));
      const trigger = screen.getByRole('combobox', { name: 'Fruit' });
      fireEvent.click(trigger);
      await waitForOpen(trigger);
      // The focus trap runs once the Modal becomes active.
      await screen.findByRole('dialog', { name: 'Fruit' });
    }

    it('focuses the selected option', async () => {
      await openSelect(FRUIT_OPTIONS, 'banana');
      expect(screen.getByRole('option', { name: 'Banana' })).toHaveFocus();
    });

    // The trap checks that the element it focused kept the focus; a handoff
    // that moved focus at once made it try the next option instead.
    it('focuses the selected option when it is not the first or second', async () => {
      await openSelect(
        [
          { value: 'apple', label: 'Apple' },
          { value: 'banana', label: 'Banana' },
          { value: 'cherry', label: 'Cherry' },
          { value: 'date', label: 'Date' },
        ],
        'cherry',
      );
      await waitFor(() => expect(screen.getByRole('option', { name: 'Cherry' })).toHaveFocus());
    });

    it('focuses the first enabled option when nothing is selected', async () => {
      await openSelect([
        { value: 'cherry', label: 'Cherry', disabled: true },
        { value: 'apple', label: 'Apple' },
        { value: 'banana', label: 'Banana' },
      ]);
      expect(screen.getByRole('option', { name: 'Apple' })).toHaveFocus();
    });

    it('focuses the first enabled option when the selected option is disabled', async () => {
      await openSelect(FRUIT_OPTIONS, 'cherry');
      expect(screen.getByRole('option', { name: 'Apple' })).toHaveFocus();
    });

    // While the inner Modal opens, the outer Modal's trap is still listening
    // and pulls focus moved into the inner one back out.
    it('focuses the selected option inside another Modal', async () => {
      await openSelect(FRUIT_OPTIONS, 'banana', (ui) => (
        <Modal visible transparent accessibilityLabel="Sheet">
          {ui}
        </Modal>
      ));
      await waitFor(() => expect(screen.getByRole('option', { name: 'Banana' })).toHaveFocus());
    });

    // Strict Mode runs the trap's mount effects twice; the cleanup gives focus
    // back to the element that had it before the Modal opened.
    it('focuses the selected option under Strict Mode', async () => {
      await openSelect(FRUIT_OPTIONS, 'banana', (ui) => <StrictMode>{ui}</StrictMode>);
      await waitFor(() => expect(screen.getByRole('option', { name: 'Banana' })).toHaveFocus());
    });

    // The trap focuses any element whose `focus()` succeeds, including one with
    // `tabindex="-1"`, so the scrim must have no tabindex at all on the web.
    // Escape closes the panel there, as in React and Web Components.
    it('keeps the scrim out of focus on the web', async () => {
      await openSelect(FRUIT_OPTIONS);
      const scrim = screen.getByTestId('fs-scrim');
      expect(scrim).not.toHaveAttribute('tabindex');
      expect(scrim).not.toHaveAttribute('role', 'button');
      expect(scrim).not.toHaveAttribute('aria-label');
    });

    // react-native-web gives a disabled Pressable `tabindex="-1"`, which the
    // trap can still focus.
    it('skips disabled options when Tab wraps around the panel', async () => {
      await openSelect(
        [
          { value: 'cherry', label: 'Cherry', disabled: true },
          { value: 'apple', label: 'Apple' },
          { value: 'banana', label: 'Banana' },
          { value: 'durian', label: 'Durian', disabled: true },
        ],
        'apple',
      );
      const { leading, trailing } = focusBrackets('Fruit');

      act(() => screen.getByRole('option', { name: 'Banana' }).focus());
      act(() => trailing.focus());
      expect(screen.getByRole('option', { name: 'Apple' })).toHaveFocus();

      act(() => leading.focus());
      expect(screen.getByRole('option', { name: 'Banana' })).toHaveFocus();
    });

    it('keeps focus in the listbox when Tab wraps around the panel', async () => {
      await openSelect(FRUIT_OPTIONS, 'banana');
      const listbox = screen.getByRole('listbox', { name: 'Fruit' });
      const { leading, trailing } = focusBrackets('Fruit');

      // Tab past the last enabled option: the trap moves focus to the first.
      act(() => screen.getByRole('option', { name: 'Banana' }).focus());
      act(() => trailing.focus());
      expect(screen.getByRole('option', { name: 'Apple' })).toHaveFocus();

      // Shift+Tab past the first option: the trap moves focus to the last.
      act(() => screen.getByRole('option', { name: 'Apple' }).focus());
      act(() => leading.focus());
      expect(listbox).toContainElement(document.activeElement as HTMLElement);
    });
  });
});

/**
 * The focusable brackets react-native-web's Modal focus trap puts before and
 * after the Modal. Tab past the last element focuses the trailing one, and the
 * trap then moves focus back into the Modal.
 */
function focusBrackets(dialogName: string): { leading: HTMLElement; trailing: HTMLElement } {
  const trap = screen.getByRole('dialog', { name: dialogName }).parentElement;
  const leading = trap?.previousElementSibling;
  const trailing = trap?.nextElementSibling;
  if (!(leading instanceof HTMLElement && trailing instanceof HTMLElement)) {
    throw new Error('focus trap brackets not found');
  }
  return { leading, trailing };
}
