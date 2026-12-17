import { tokens } from '@ghds/tokens';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { cssVars } from '../lib/cssVars.js';
import { DatePicker } from './DatePicker.js';

describe('DatePicker', () => {
  it('renders a trigger with the placeholder when empty', () => {
    render(<DatePicker label="Due date" placeholder="Pick a day" />);
    expect(screen.getByText('Pick a day')).toBeInTheDocument();
    expect(screen.getByRole('button')).toHaveAttribute('aria-haspopup', 'dialog');
  });

  it('paints the placeholder with the placeholder token, not a faded text colour (GHD-106)', () => {
    render(<DatePicker label="Due date" placeholder="Pick a day" />);
    const placeholder = screen.getByText('Pick a day');
    expect(placeholder.style.color).toBe(cssVars.comp.datePicker.text.placeholder);
    expect(placeholder.style.opacity).toBe('');
  });

  it('shows the formatted selected value', () => {
    render(
      <DatePicker label="Due date" value={new Date(2026, 5, 15)} format={() => 'Jun 15, 2026'} />,
    );
    expect(screen.getByText('Jun 15, 2026')).toBeInTheDocument();
  });

  it('opens the calendar and selects a date', async () => {
    const onChange = vi.fn<(date: Date) => void>();
    render(
      <DatePicker label="Due date" defaultValue={new Date(2026, 5, 10)} onChange={onChange} />,
    );
    // Only the field trigger is accessible while the popover is closed.
    await userEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('grid')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Mon Jun 15 2026' }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]?.[0].getDate()).toBe(15);
  });

  it('sizes the field from the comp.datePicker.field.minWidth token', () => {
    render(<DatePicker label="Due date" />);
    expect(
      screen.getByRole('button').closest<HTMLElement>('[style*="min-width"]')?.style.minWidth,
    ).toBe(tokens.comp.datePicker.field.minWidth);
  });
});
