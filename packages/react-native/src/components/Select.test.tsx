import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { type ReactElement, StrictMode } from 'react';
import { Modal, Platform } from 'react-native';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lightTheme, panelCloseButton, renderWithTheme } from '../test-utils.js';
import { darkTheme, type Theme } from '../theme/theme.js';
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

/** Stroke colours in the trigger's SVGs that match `selector`; the chevron has the icon viewBox. */
function strokesIn(selector: string): Set<string | null> {
  const paths = screen.getByRole('combobox').querySelectorAll(`${selector} path`);
  return new Set(
    Array.from(paths, (path) => path.getAttribute('stroke')).filter(
      (stroke) => stroke !== null && stroke !== 'none',
    ),
  );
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

  describe('trigger text colour (GHD-115)', () => {
    /** The colour jsdom reports for a hex theme colour. */
    const computed = (hex: string): string => {
      const probe = document.createElement('span');
      probe.style.color = hex;
      return probe.style.color;
    };

    describe.each([
      ['light', lightTheme],
      ['dark', darkTheme],
    ] as const)('%s theme', (_themeName, theme: Theme) => {
      it.each([
        ['placeholder', false, undefined, theme.colors.selectTriggerTextPlaceholder],
        ['placeholder', true, undefined, theme.colors.selectTriggerTextDisabled],
        ['selected value', false, 'banana', theme.colors.selectTriggerTextDefault],
        ['selected value', true, 'banana', theme.colors.selectTriggerTextDisabled],
      ])('paints the %s with its token (disabled: %s)', (_name, disabled, value, color) => {
        renderWithTheme(
          <Select
            label="Fruit"
            options={FRUIT_OPTIONS}
            placeholder="Choose a fruit"
            value={value}
            disabled={disabled}
          />,
          theme,
        );
        const trigger = within(screen.getByRole('combobox'));
        const text = trigger.getByText(value ? 'Banana' : 'Choose a fruit');
        expect(getComputedStyle(text).color).toBe(computed(color));
      });
    });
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

  // The outline colour is too faint for an icon; React and Web Components use the text colour.
  describe.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ] as const)('chevron colour, %s theme (GHD-132)', (_themeName, theme: Theme) => {
    it.each([
      ['no value', false, undefined, theme.colors.selectTriggerTextDefault],
      ['a value', false, 'banana', theme.colors.selectTriggerTextDefault],
      ['no value', true, undefined, theme.colors.selectTriggerTextDisabled],
      ['a value', true, 'banana', theme.colors.selectTriggerTextDisabled],
    ])('uses the text colour with %s (disabled: %s)', (_name, disabled, value, color) => {
      renderWithTheme(
        <Select label="Fruit" options={FRUIT_OPTIONS} value={value} disabled={disabled} />,
        theme,
      );
      expect(strokesIn('svg[viewBox="0 0 24 24"]')).toEqual(new Set([color]));
    });
  });

  it('updates the outline colour on focus and blur, but not the chevron', () => {
    renderWithTheme(<Select label="Fruit" options={FRUIT_OPTIONS} testID="fruit-select" />);
    const trigger = screen.getByRole('combobox');
    // Give the trigger a size so its sketch outline is drawn.
    act(() => {
      const node = screen.getByTestId('fruit-select') as HTMLElement & {
        __reactLayoutHandler?: (e: unknown) => void;
      };
      node.__reactLayoutHandler?.({
        nativeEvent: { layout: { x: 0, y: 0, width: 200, height: 40 } },
      });
    });
    const outline = () => strokesIn('svg:not([viewBox="0 0 24 24"])');
    const chevron = new Set([lightTheme.colors.selectTriggerTextDefault]);

    expect(outline()).toEqual(new Set([lightTheme.colors.selectTriggerStrokeDefault]));
    fireEvent.focus(trigger);
    expect(outline()).toEqual(new Set([lightTheme.colors.selectTriggerStrokeFocus]));
    expect(strokesIn('svg[viewBox="0 0 24 24"]')).toEqual(chevron);
    fireEvent.blur(trigger);
    expect(outline()).toEqual(new Set([lightTheme.colors.selectTriggerStrokeDefault]));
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

    // Touch screen readers have no Escape key, and on the web the scrim takes
    // no focus. A listbox holds only options, so the button is outside it.
    it('has a Close button in the panel, outside the listbox (GHD-120)', async () => {
      renderWithTheme(<Select label="Fruit" options={FRUIT_OPTIONS} value="banana" />);
      const trigger = screen.getByRole('combobox');
      fireEvent.click(trigger);
      await waitForOpen(trigger);
      await screen.findByRole('dialog', { name: 'Fruit' });
      const close = await panelCloseButton('Close');
      expect(screen.getByRole('listbox', { name: 'Fruit' })).not.toContainElement(close);
      fireEvent.click(close);
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });

    // On Android a role on a ScrollView changes the class that accessibility
    // services use to tell a scroll container. Native has no Close button in
    // the panel, so the menu role stays on the panel there (GHD-120).
    it('keeps the native menu role on the panel, not its scroll area', async () => {
      const os = Platform.OS;
      Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
      try {
        renderWithTheme(<Select label="Fruit" options={FRUIT_OPTIONS} />);
        const trigger = screen.getByRole('combobox');
        fireEvent.click(trigger);
        await waitForOpen(trigger);
        const menu = screen.getByRole('menu', { name: 'Fruit' });
        // The panel is the positioned element.
        expect(menu.style.position).toBe('absolute');
      } finally {
        Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
      }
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
      await waitFor(() => expect(screen.getByRole('option', { name: 'Banana' })).toHaveFocus());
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
      await waitFor(() => expect(screen.getByRole('option', { name: 'Apple' })).toHaveFocus());
    });

    it('focuses the first enabled option when the selected option is disabled', async () => {
      await openSelect(FRUIT_OPTIONS, 'cherry');
      await waitFor(() => expect(screen.getByRole('option', { name: 'Apple' })).toHaveFocus());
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

      // Shift+Tab wraps to the panel's Close button, after the options (GHD-120).
      expect(screen.getByRole('option', { name: 'Durian' })).not.toHaveAttribute('tabindex');
      act(() => leading.focus());
      expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    });

    it('keeps focus in the panel when Tab wraps around it', async () => {
      await openSelect(FRUIT_OPTIONS, 'banana');
      const dialog = screen.getByRole('dialog', { name: 'Fruit' });
      const { leading, trailing } = focusBrackets('Fruit');

      // Tab past the last enabled option: the trap moves focus to the first.
      act(() => screen.getByRole('option', { name: 'Banana' }).focus());
      act(() => trailing.focus());
      expect(screen.getByRole('option', { name: 'Apple' })).toHaveFocus();

      // Shift+Tab past the first option: the trap moves focus to the last
      // control, the panel's Close button (GHD-120).
      act(() => screen.getByRole('option', { name: 'Apple' }).focus());
      act(() => leading.focus());
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
      expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    });
  });

  // The panel had no scroll area: options past the window edge could not be
  // seen or pressed. React and Web Components cap the panel at the space left
  // and scroll the options (GHD-121).
  describe('long lists (GHD-121)', () => {
    const LONG_OPTIONS: SelectOption[] = Array.from({ length: 30 }, (_, i) => ({
      value: `option-${i + 1}`,
      label: `Option ${i + 1}`,
    }));
    const { xs, sm } = lightTheme.spacing;
    const WINDOW_HEIGHT = 450;
    const TRIGGER_HEIGHT = 40;
    let restoreWindow: (() => void) | undefined;
    let scrollSpy: ReturnType<typeof vi.fn<(options?: ScrollToOptions) => void>>;

    /** react-native-web reads the window height from the root element's clientHeight under jsdom. */
    function setWindowHeight(height: number): void {
      const root = document.documentElement;
      const previous = Object.getOwnPropertyDescriptor(root, 'clientHeight');
      Object.defineProperty(root, 'clientHeight', { configurable: true, value: height });
      act(() => window.dispatchEvent(new Event('resize')));
      restoreWindow = () => {
        if (previous) {
          Object.defineProperty(root, 'clientHeight', previous);
        } else {
          Reflect.deleteProperty(root, 'clientHeight');
        }
        window.dispatchEvent(new Event('resize'));
      };
    }

    beforeEach(() => {
      setWindowHeight(WINDOW_HEIGHT);
      // jsdom has no Element#scroll; react-native-web's ScrollView calls it to scroll.
      scrollSpy = vi.fn<(options?: ScrollToOptions) => void>();
      Object.defineProperty(HTMLElement.prototype, 'scroll', {
        configurable: true,
        writable: true,
        value: scrollSpy,
      });
    });

    afterEach(() => {
      vi.restoreAllMocks();
      restoreWindow?.();
      Reflect.deleteProperty(HTMLElement.prototype, 'scroll');
    });

    /** Fire react-native-web's stored onLayout handler (jsdom never lays out). */
    function layout(node: HTMLElement, y: number, height: number): void {
      const target = node as HTMLElement & { __reactLayoutHandler?: (event: unknown) => void };
      act(() => {
        target.__reactLayoutHandler?.({
          nativeEvent: { layout: { x: 0, y, width: 200, height } },
        });
      });
    }

    /** The scroll container that holds the options. */
    function scroller(): HTMLElement {
      let node = content().parentElement;
      // react-native-web sets the property on every View, to undefined without onLayout.
      while (
        node &&
        typeof (node as { __reactLayoutHandler?: unknown }).__reactLayoutHandler !== 'function'
      ) {
        node = node.parentElement;
      }
      if (!node) {
        throw new Error('no scroll container with an onLayout handler around the options');
      }
      return node;
    }

    /** The scroll area's content, whose layout gives the options' full height. */
    function content(): HTMLElement {
      const node = screen.getAllByRole('option')[0]?.parentElement;
      if (!node) {
        throw new Error('no content container around the options');
      }
      return node;
    }

    async function openAt(top: number, value?: string): Promise<HTMLElement> {
      renderWithTheme(<Select label="Fruit" options={LONG_OPTIONS} value={value} />);
      const trigger = screen.getByRole('combobox', { name: 'Fruit' });
      vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(
        new DOMRect(16, top, 200, TRIGGER_HEIGHT),
      );
      fireEvent.click(trigger);
      await waitForOpen(trigger);
      return panel();
    }

    /** The panel around the listbox, which is its scroll area (GHD-120). */
    function panel(): HTMLElement {
      const node = screen.getByRole('listbox', { name: 'Fruit' }).parentElement;
      if (!node) {
        throw new Error('no panel around the listbox');
      }
      return node;
    }

    it('caps the panel at the space below the trigger', async () => {
      const box = await openAt(20);
      const below = WINDOW_HEIGHT - (20 + TRIGGER_HEIGHT) - xs - sm;
      expect(box.style.maxHeight).toBe(`${below}px`);
      expect(box.style.top).toBe(`${20 + TRIGGER_HEIGHT + xs}px`);
    });

    it('opens above, capped at the space there, when the trigger is near the bottom', async () => {
      const top = 380;
      const box = await openAt(top);
      const above = top - xs - sm;
      expect(box.style.maxHeight).toBe(`${above}px`);
      // The panel ends just above the trigger, at its measured height.
      layout(content(), 0, 280);
      expect(box.style.top).toBe(`${top - xs - 280}px`);
    });

    // Wrapped labels or larger text make rows taller than the estimate.
    it('opens above when the measured options do not fit below, though the estimate did', async () => {
      renderWithTheme(<Select label="Fruit" options={FRUIT_OPTIONS} />);
      const trigger = screen.getByRole('combobox', { name: 'Fruit' });
      const top = 250;
      vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(
        new DOMRect(16, top, 200, TRIGGER_HEIGHT),
      );
      fireEvent.click(trigger);
      await waitForOpen(trigger);
      const box = panel();
      expect(box.style.top).toBe(`${top + TRIGGER_HEIGHT + xs}px`);

      layout(content(), 0, 200);
      expect(box.style.maxHeight).toBe(`${top - xs - sm}px`);
      expect(box.style.top).toBe(`${top - xs - 200}px`);
    });

    it('scrolls the selected option into view when the panel opens', async () => {
      await openAt(20, 'option-30');
      layout(scroller(), 0, 200);
      layout(screen.getByRole('option', { name: 'Option 30' }), 29 * 36, 36);
      expect(scrollSpy).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ top: 30 * 36 + xs - 200 }),
      );
    });

    // A wrapped label can make the row taller than the scroll area.
    it('keeps the start of a selected option taller than the scroll area in view', async () => {
      await openAt(20, 'option-30');
      layout(scroller(), 0, 60);
      layout(screen.getByRole('option', { name: 'Option 30' }), 1000, 100);
      expect(scrollSpy).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ top: 1000 - xs }),
      );
    });

    it('does not scroll when the selected option is already in view', async () => {
      await openAt(20, 'option-2');
      layout(scroller(), 0, 200);
      layout(screen.getByRole('option', { name: 'Option 2' }), 36, 36);
      expect(scrollSpy).not.toHaveBeenCalled();
    });

    it('scrolls only once per opening, so a later layout keeps the user’s scroll', async () => {
      await openAt(20, 'option-30');
      layout(scroller(), 0, 200);
      const last = screen.getByRole('option', { name: 'Option 30' });
      layout(last, 29 * 36, 36);
      layout(scroller(), 0, 180);
      layout(last, 29 * 36, 36);
      expect(scrollSpy).toHaveBeenCalledOnce();
    });

    // Firefox can focus a scroll container itself, so the Modal's focus trap
    // focused the scroll area, not an option, and Enter did nothing.
    /** Emulate Firefox, which can focus a scroll container: react-native-web's scroll area. */
    function focusableScrollAreas(): void {
      const focus = HTMLElement.prototype.focus;
      vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(function (
        this: HTMLElement,
        options?: FocusOptions,
      ) {
        if (/\br-overflowY-/.test(this.className) && !this.hasAttribute('tabindex')) {
          this.setAttribute('tabindex', '-1');
        }
        focus.call(this, options);
      });
    }

    it('hands the focus to the selected option when the trap focuses the scroll area', async () => {
      focusableScrollAreas();
      await openAt(20, 'option-30');
      await screen.findByRole('dialog', { name: 'Fruit' });
      await waitFor(() => expect(screen.getByRole('option', { name: 'Option 30' })).toHaveFocus());
    });

    // Firefox puts the scroll area in the tab order just before the options.
    it('wraps Shift+Tab from the first option to the Close button, past the scroll area', async () => {
      focusableScrollAreas();
      await openAt(20, 'option-1');
      await screen.findByRole('dialog', { name: 'Fruit' });
      const first = screen.getByRole('option', { name: 'Option 1' });
      await waitFor(() => expect(first).toHaveFocus());

      act(() => scroller().focus());
      // The Close button is the panel's last control (GHD-120).
      await waitFor(() => expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus());
    });

    // Chromium leaves the scroll area out of the tab order but lets the trap
    // focus it, coming from the bracket before the panel.
    it('wraps Shift+Tab to the Close button when the trap focuses the scroll area', async () => {
      focusableScrollAreas();
      await openAt(20, 'option-1');
      await screen.findByRole('dialog', { name: 'Fruit' });
      const first = screen.getByRole('option', { name: 'Option 1' });
      await waitFor(() => expect(first).toHaveFocus());

      act(() => focusBrackets('Fruit').leading.focus());
      await waitFor(() => expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus());
    });

    it('wraps Tab from the last option to the first when the trap focuses the scroll area', async () => {
      focusableScrollAreas();
      await openAt(20, 'option-30');
      await screen.findByRole('dialog', { name: 'Fruit' });
      const last = screen.getByRole('option', { name: 'Option 30' });
      await waitFor(() => expect(last).toHaveFocus());

      act(() => focusBrackets('Fruit').trailing.focus());
      await waitFor(() => expect(screen.getByRole('option', { name: 'Option 1' })).toHaveFocus());
    });

    it('scrolls the selected option into view again when the panel reopens', async () => {
      await openAt(20, 'option-30');
      layout(scroller(), 0, 200);
      const last = screen.getByRole('option', { name: 'Option 30' });
      layout(last, 29 * 36, 36);
      fireEvent.click(last);
      const trigger = screen.getByRole('combobox', { name: 'Fruit' });
      await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));

      fireEvent.click(trigger);
      await waitForOpen(trigger);
      layout(scroller(), 0, 200);
      layout(screen.getByRole('option', { name: 'Option 30' }), 29 * 36, 36);
      expect(scrollSpy).toHaveBeenCalledTimes(2);
    });
  });
});

describe('Select disabled while open (GHD-145)', () => {
  const select = (disabled: boolean) => (
    <Select label="Fruit" options={FRUIT_OPTIONS} disabled={disabled} />
  );
  const trigger = () => screen.getByRole('combobox', { hidden: true });

  it('closes the panel, so no option can be chosen, and stays closed when re-enabled', async () => {
    const { rerender } = renderWithTheme(select(false));
    fireEvent.click(trigger());
    await waitForOpen(trigger());
    rerender(select(true));
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('option')).toBeNull();
    rerender(select(false));
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  // The panel opens only once the trigger is measured, which can end after the Select is disabled.
  it('does not open when it is disabled while the trigger is measured', async () => {
    const { rerender } = renderWithTheme(select(false));
    fireEvent.click(trigger());
    rerender(select(true));
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    rerender(select(false));
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('does not open when it is also re-enabled before the measurement ends', async () => {
    const { rerender } = renderWithTheme(select(false));
    fireEvent.click(trigger());
    rerender(select(true));
    rerender(select(false));
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  // The disabled state can arrive while a click is on its way to the option.
  it('ignores an option clicked as the field becomes disabled', async () => {
    const onValueChange = vi.fn();
    const field = (disabled: boolean) => (
      <Select
        label="Fruit"
        options={FRUIT_OPTIONS}
        onValueChange={onValueChange}
        disabled={disabled}
      />
    );
    const { rerender } = renderWithTheme(field(false));
    fireEvent.click(trigger());
    await waitForOpen(trigger());
    const banana = screen.getByRole('option', { name: 'Banana' });
    document.addEventListener('click', () => rerender(field(true)), { capture: true, once: true });
    // Not `fireEvent`: it would hold the disabled render back until the click is over.
    banana.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onValueChange).not.toHaveBeenCalled();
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
