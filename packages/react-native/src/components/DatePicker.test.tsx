import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  darkTheme,
  expectNamedOverlay,
  expectScrimOutOfFocus,
  lightTheme,
  modalOverlay,
  panelCloseButton,
  renderWithTheme,
} from '../test-utils.js';
import { DatePicker } from './DatePicker.js';

describe('DatePicker', () => {
  it('shows the placeholder when no value is set', () => {
    renderWithTheme(<DatePicker label="Due" placeholder="Pick a day" testID="dp" />);
    expect(screen.getByText('Pick a day')).toBeInTheDocument();
    expect(screen.getByTestId('dp')).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens the calendar and selects a date', () => {
    const onChange = vi.fn<(date: Date) => void>();
    renderWithTheme(
      <DatePicker label="Due" value={new Date(2026, 6, 1)} onChange={onChange} testID="dp" />,
    );
    fireEvent.click(screen.getByTestId('dp'));
    expect(screen.getByText('July 2026')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(new Date(2026, 6, 20).toDateString()));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]?.[0].getDate()).toBe(20);
  });

  it('does not open when disabled (dark theme)', () => {
    renderWithTheme(<DatePicker label="Due" disabled testID="dp" />, darkTheme);
    fireEvent.click(screen.getByTestId('dp'));
    expect(screen.queryByText(/2026/)).toBeNull();
  });
});

describe('DatePicker disabled while open (GHD-145)', () => {
  const value = new Date(2026, 6, 1);

  it('closes the calendar, so no date can be picked', () => {
    const { rerender } = renderWithTheme(<DatePicker label="Due" value={value} testID="dp" />);
    fireEvent.click(screen.getByTestId('dp'));
    expect(screen.getByTestId('dp-calendar')).toBeInTheDocument();
    rerender(<DatePicker label="Due" value={value} testID="dp" disabled />);
    expect(screen.getByTestId('dp')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('dp-calendar')).toBeNull();
  });

  // The disabled state can arrive while a click is on its way to the day.
  it('ignores a day clicked as the field becomes disabled', () => {
    const onChange = vi.fn();
    const field = (disabled: boolean) => (
      <DatePicker label="Due" value={value} onChange={onChange} testID="dp" disabled={disabled} />
    );
    const { rerender } = renderWithTheme(field(false));
    fireEvent.click(screen.getByTestId('dp'));
    const day = screen.getByLabelText(new Date(2026, 6, 20).toDateString());
    document.addEventListener('click', () => rerender(field(true)), { capture: true, once: true });
    // Not `fireEvent`: it would hold the disabled render back until the click is over.
    day.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('stays closed when re-enabled', () => {
    const { rerender } = renderWithTheme(<DatePicker label="Due" value={value} testID="dp" />);
    fireEvent.click(screen.getByTestId('dp'));
    rerender(<DatePicker label="Due" value={value} testID="dp" disabled />);
    rerender(<DatePicker label="Due" value={value} testID="dp" />);
    expect(screen.queryByTestId('dp-calendar')).toBeNull();
  });
});

// The outline colour is too faint for an icon; React and Web Components use the text colour.
describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('DatePicker icon colour, %s theme (GHD-139)', (_themeName, theme) => {
  it.each([
    ['no value', undefined],
    ['a value', new Date(2026, 6, 1)],
  ])('uses the text colour with %s', (_name, value) => {
    renderWithTheme(<DatePicker label="Due" value={value} testID="dp" />, theme);
    const paths = screen.getByTestId('dp').querySelectorAll('svg[viewBox="0 0 24 24"] path');
    const strokes = Array.from(paths, (path) => path.getAttribute('stroke'));
    expect(new Set(strokes.filter((stroke) => stroke !== null && stroke !== 'none'))).toEqual(
      new Set([theme.colors.datePickerTextValue]),
    );
  });
});

/** `#rrggbb` → the `rgb(r, g, b)` string jsdom reports for a computed colour. */
function rgb(hex: string): string {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}

/** Give the field a size so its sketch outline is drawn. */
function layout() {
  act(() => {
    const node = screen.getByTestId('dp') as HTMLElement & {
      __reactLayoutHandler?: (e: unknown) => void;
    };
    node.__reactLayoutHandler?.({
      nativeEvent: { layout: { x: 0, y: 0, width: 200, height: 40 } },
    });
  });
}

/** The field's background, the stroke colours of its outline and its icon, and its text colour. */
function fieldColors(text: string) {
  const field = screen.getByTestId('dp');
  const strokes = (selector: string) =>
    Array.from(field.querySelectorAll(selector), (path) => path.getAttribute('stroke')).filter(
      (stroke) => stroke !== null && stroke !== 'none',
    );
  return {
    bg: getComputedStyle(field.firstElementChild as HTMLElement).backgroundColor,
    outline: [...new Set(strokes('svg:not([viewBox="0 0 24 24"]) path'))],
    icon: [...new Set(strokes('svg[viewBox="0 0 24 24"] path'))],
    text: getComputedStyle(screen.getByText(text)).color,
  };
}

// The field looked the same enabled and disabled.
describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('DatePicker field colours, %s theme (GHD-144)', (_themeName, theme) => {
  const { colors } = theme;

  it.each([
    ['no value', undefined],
    ['a value', new Date(2026, 6, 1)],
  ])('uses the disabled tokens with %s', (_name, value) => {
    renderWithTheme(
      <DatePicker label="Due" placeholder="Pick a day" value={value} testID="dp" disabled />,
      theme,
    );
    layout();
    // The field formats the date for the locale of the machine.
    const text =
      value?.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) ??
      'Pick a day';
    expect(fieldColors(text)).toEqual({
      bg: rgb(colors.datePickerFieldBgDisabled),
      outline: [colors.datePickerFieldStrokeDisabled],
      icon: [colors.datePickerTextDisabled],
      text: rgb(colors.datePickerTextDisabled),
    });
  });

  it('uses the enabled tokens when not disabled', () => {
    renderWithTheme(<DatePicker label="Due" placeholder="Pick a day" testID="dp" />, theme);
    layout();
    expect(fieldColors('Pick a day')).toEqual({
      bg: rgb(colors.datePickerFieldBgDefault),
      outline: [colors.datePickerFieldStrokeDefault],
      icon: [colors.datePickerTextValue],
      text: rgb(colors.datePickerTextPlaceholder),
    });
  });
});

describe('DatePicker overlay on the web (GHD-117)', () => {
  const openPicker = () => {
    renderWithTheme(<DatePicker label="Due" value={new Date(2026, 6, 1)} testID="dp" />);
    fireEvent.click(screen.getByTestId('dp'));
  };

  it('names the overlay dialog after the label', () => {
    openPicker();
    expectNamedOverlay('Due');
  });

  // Touch screen readers have no Escape key, and on the web the scrim takes no focus.
  it('has a Close button in the panel for touch screen readers (GHD-120)', async () => {
    openPicker();
    const close = await panelCloseButton('Close');
    fireEvent.click(close);
    await waitFor(() => expect(modalOverlay()).toBeNull());
  });

  // The calendar aligns itself to the start of the overlay; the box that holds
  // it and the Close button must too, or the calendar moves to the centre.
  it('keeps the calendar at the start of the overlay with its Close button', async () => {
    openPicker();
    await panelCloseButton('Close');
    const calendar = screen.getByTestId('dp-calendar');
    expect(calendar.parentElement).toHaveStyle({ alignSelf: 'flex-start' });
  });

  it('keeps the scrim out of focus', () => {
    openPicker();
    expectScrimOutOfFocus(screen.getByTestId('dp-scrim'));
  });

  it('removes the overlay as soon as it closes', () => {
    openPicker();
    fireEvent.click(screen.getByTestId('dp-scrim'));
    expect(modalOverlay()).toBeNull();
  });
});
