import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  cssColor,
  darkTheme,
  expectNamedOverlay,
  expectScrimOutOfFocus,
  fireLayout,
  iconStrokes,
  lightTheme,
  modalOverlay,
  outlineStrokes,
  panelCloseButton,
  renderWithTheme,
  textColorOf,
} from '../test-utils.js';
import type { CalendarProps } from './Calendar.js';
import { DatePicker } from './DatePicker.js';

// The real Calendar, with the onChange it was last rendered with kept for a test to call.
const calendar = vi.hoisted(() => ({ onChange: undefined as CalendarProps['onChange'] }));
vi.mock('./Calendar.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./Calendar.js')>();
  return {
    ...actual,
    Calendar: (props: CalendarProps) => {
      calendar.onChange = props.onChange;
      return <actual.Calendar {...props} />;
    },
  };
});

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

  // The disabled state can arrive while a click is on its way to the day. The
  // calendar closes before the click lands, so this covers the close on disable.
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

  // The calendar renders once more with the disabled field's handler before
  // the field closes it; a day pressed in that render must not set a date.
  it('ignores a date chosen from the calendar of a disabled field', () => {
    const onChange = vi.fn();
    const { rerender } = renderWithTheme(
      <DatePicker label="Due" value={value} onChange={onChange} testID="dp" />,
    );
    fireEvent.click(screen.getByTestId('dp'));
    rerender(<DatePicker label="Due" value={value} onChange={onChange} testID="dp" disabled />);
    const select = calendar.onChange;
    // Fails if DatePicker stops rendering the mocked Calendar.
    expect(select).toBeDefined();
    act(() => select?.(new Date(2026, 6, 20)));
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
    expect(new Set(iconStrokes('dp'))).toEqual(new Set([theme.colors.datePickerTextValue]));
  });
});

/** The field's background, the stroke colours of its outline and its icon, and its text colour. */
function fieldColors(text: string) {
  const field = screen.getByTestId('dp');
  return {
    bg: getComputedStyle(field.firstElementChild as HTMLElement).backgroundColor,
    outline: [...new Set(outlineStrokes(field))],
    icon: [...new Set(iconStrokes(field))],
    text: textColorOf(text),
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
    fireLayout('dp', { width: 200, height: 40 });
    // The field formats the date for the locale of the machine.
    const text =
      value?.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) ??
      'Pick a day';
    expect(fieldColors(text)).toEqual({
      bg: cssColor(colors.datePickerFieldBgDisabled),
      outline: [colors.datePickerFieldStrokeDisabled],
      icon: [colors.datePickerTextDisabled],
      text: cssColor(colors.datePickerTextDisabled),
    });
  });

  it('uses the enabled tokens when not disabled', () => {
    renderWithTheme(<DatePicker label="Due" placeholder="Pick a day" testID="dp" />, theme);
    fireLayout('dp', { width: 200, height: 40 });
    expect(fieldColors('Pick a day')).toEqual({
      bg: cssColor(colors.datePickerFieldBgDefault),
      outline: [colors.datePickerFieldStrokeDefault],
      icon: [colors.datePickerTextValue],
      text: cssColor(colors.datePickerTextPlaceholder),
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
