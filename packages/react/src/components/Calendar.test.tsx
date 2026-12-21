import { tokens } from '@ghds/tokens';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Calendar } from './Calendar.js';

// A fixed month so the grid is deterministic: June 2026 (1st is a Monday).
const JUNE_2026 = new Date(2026, 5, 15);

describe('Calendar', () => {
  it('renders a labelled grid with the displayed month', () => {
    render(<Calendar defaultMonth={JUNE_2026} aria-label="Choose date" />);
    expect(screen.getByRole('grid', { name: 'Choose date' })).toBeInTheDocument();
    expect(screen.getByText('June 2026')).toBeInTheDocument();
  });

  it('selects a day on click', async () => {
    const onSelect = vi.fn<(date: Date) => void>();
    render(<Calendar defaultMonth={JUNE_2026} onSelect={onSelect} />);
    await userEvent.click(screen.getByRole('button', { name: 'Mon Jun 15 2026' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0]?.[0]).toBeInstanceOf(Date);
    expect(onSelect.mock.calls[0]?.[0].getDate()).toBe(15);
  });

  it('marks the selected day with aria-pressed', () => {
    render(<Calendar value={JUNE_2026} defaultMonth={JUNE_2026} />);
    expect(screen.getByRole('button', { name: 'Mon Jun 15 2026' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('marks a clicked day as selected when uncontrolled', async () => {
    render(<Calendar defaultValue={JUNE_2026} />);
    await userEvent.click(screen.getByRole('button', { name: 'Sat Jun 20 2026' }));
    expect(screen.getByRole('button', { pressed: true })).toHaveAccessibleName('Sat Jun 20 2026');
  });

  it('keeps a controlled value and reports the clicked day', async () => {
    const onSelect = vi.fn<(date: Date) => void>();
    render(<Calendar value={JUNE_2026} onSelect={onSelect} />);
    const day20 = screen.getByRole('button', { name: 'Sat Jun 20 2026' });
    await userEvent.click(day20);
    expect(onSelect.mock.calls[0]?.[0].getDate()).toBe(20);
    expect(screen.getByRole('button', { pressed: true })).toHaveAccessibleName('Mon Jun 15 2026');
    expect(day20).toHaveAttribute('tabindex', '0');
  });

  it('opens on the month of its value when no month is given', () => {
    render(<Calendar defaultValue={new Date(2027, 2, 4)} />);
    expect(screen.getByText('March 2027')).toBeInTheDocument();
  });

  it('keeps a controlled month and reports the requested one', async () => {
    const onMonthChange = vi.fn<(month: Date) => void>();
    render(<Calendar month={JUNE_2026} onMonthChange={onMonthChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Next month' }));
    expect(onMonthChange.mock.calls[0]?.[0].getMonth()).toBe(6);
    expect(screen.getByText('June 2026')).toBeInTheDocument();
  });

  it('moves focus with arrow keys (roving tabindex)', async () => {
    render(<Calendar value={JUNE_2026} defaultMonth={JUNE_2026} />);
    const day15 = screen.getByRole('button', { name: 'Mon Jun 15 2026' });
    expect(day15).toHaveAttribute('tabindex', '0');
    day15.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('button', { name: 'Tue Jun 16 2026' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('button', { name: 'Tue Jun 23 2026' })).toHaveFocus();
  });

  it('changes month with the navigation buttons', async () => {
    render(<Calendar defaultMonth={JUNE_2026} />);
    await userEvent.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByText('July 2026')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    await userEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(screen.getByText('May 2026')).toBeInTheDocument();
  });

  it('keeps a keyboard tab stop when the shown month has no focused day', () => {
    // Controlled month diverges from the (out-of-view) selection: the grid must
    // still expose exactly one roving tab stop so it stays keyboard-reachable.
    render(<Calendar month={new Date(2030, 0, 1)} value={new Date(2020, 5, 10)} />);
    const tabbable = screen
      .getAllByRole('button')
      .filter((el) => el.getAttribute('tabindex') === '0');
    expect(tabbable).toHaveLength(1);
    expect(tabbable[0]).toHaveTextContent('1');
  });

  it('does not select a disabled day', async () => {
    const onSelect = vi.fn();
    render(
      <Calendar
        defaultMonth={JUNE_2026}
        onSelect={onSelect}
        isDateDisabled={(d) => d.getDate() === 20}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Sat Jun 20 2026' }));
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('dims a disabled day with sys.opacity.disabled', () => {
    render(<Calendar defaultMonth={JUNE_2026} isDateDisabled={(d) => d.getDate() === 20} />);
    expect(screen.getByRole('button', { name: 'Sat Jun 20 2026' }).style.opacity).toBe(
      String(tokens.sys.opacity.disabled),
    );
    expect(screen.getByRole('button', { name: 'Fri Jun 19 2026' }).style.opacity).toBe('1');
  });
});
