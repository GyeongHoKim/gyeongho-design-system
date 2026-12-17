import { fireEvent, screen, waitFor } from '@testing-library/react';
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
