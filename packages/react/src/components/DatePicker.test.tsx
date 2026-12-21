import { tokens } from '@ghds/tokens';
import { act, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { cssVars } from '../lib/cssVars.js';
import { sketchPaints } from '../test/sketch.js';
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

  it('keeps a controlled value and reports the picked date', async () => {
    const onChange = vi.fn<(date: Date) => void>();
    render(
      <DatePicker
        label="Due date"
        value={new Date(2026, 5, 10)}
        onChange={onChange}
        format={(date) => `day ${date.getDate()}`}
      />,
    );
    await userEvent.click(screen.getByRole('button'));
    await userEvent.click(screen.getByRole('button', { name: 'Mon Jun 15 2026' }));
    expect(onChange.mock.calls[0]?.[0].getDate()).toBe(15);
    expect(screen.getByText('day 10')).toBeInTheDocument();
  });

  it('shows the picked date when uncontrolled', async () => {
    render(
      <DatePicker
        label="Due date"
        defaultValue={new Date(2026, 5, 10)}
        format={(date) => `day ${date.getDate()}`}
      />,
    );
    await userEvent.click(screen.getByRole('button'));
    await userEvent.click(screen.getByRole('button', { name: 'Mon Jun 15 2026' }));
    expect(screen.getByText('day 15')).toBeInTheDocument();
  });

  it('sizes the field from the comp.datePicker.field.minWidth token', () => {
    render(<DatePicker label="Due date" />);
    expect(screen.getByRole('button', { name: 'Due date' }).style.minWidth).toBe(
      tokens.comp.datePicker.field.minWidth,
    );
  });

  describe('disabled (GHD-144)', () => {
    const c = cssVars.comp.datePicker;
    const trigger = () => screen.getByRole('button');
    const fills = () => sketchPaints(trigger()).fills;
    const strokes = () => sketchPaints(trigger()).strokes;

    it.each([
      ['the placeholder', undefined, 'Pick a day'],
      ['the value', new Date(2026, 5, 15), 'Jun 15, 2026'],
    ])('paints %s with comp.datePicker.text.disabled', (_name, value, text) => {
      render(
        <DatePicker
          label="Due date"
          placeholder="Pick a day"
          value={value}
          format={() => 'Jun 15, 2026'}
          disabled
        />,
      );
      // The calendar icon takes the colour of the trigger, so both must change.
      expect(trigger().style.color).toBe(c.text.disabled);
      expect(getComputedStyle(screen.getByText(text)).color).toBe(
        getComputedStyle(trigger()).color,
      );
    });

    it('fills and outlines the field with the disabled tokens', () => {
      render(<DatePicker label="Due date" disabled />);
      expect(fills()).toContain(c.field.bg.disabled);
      expect(strokes()).toContain(c.field.stroke.disabled);
      expect(fills()).not.toContain(c.field.bg.default);
      expect(strokes()).not.toContain(c.field.stroke.default);
    });

    it('drops the focus outline when it becomes disabled while focused', () => {
      const { rerender } = render(<DatePicker label="Due date" />);
      act(() => trigger().focus());
      expect(strokes()).toContain(c.field.stroke.focus);
      rerender(<DatePicker label="Due date" disabled />);
      expect(strokes()).toContain(c.field.stroke.disabled);
      expect(strokes()).not.toContain(c.field.stroke.focus);
    });

    it('uses the enabled tokens when not disabled', () => {
      render(<DatePicker label="Due date" value={new Date(2026, 5, 15)} />);
      expect(trigger().style.color).toBe(c.text.value);
      expect(fills()).toContain(c.field.bg.default);
      expect(strokes()).toContain(c.field.stroke.default);
    });
  });

  describe('disabling while open (GHD-145)', () => {
    const trigger = () => screen.getByRole('button', { name: 'Due date' });

    it('closes the calendar, so no date can be picked', async () => {
      const { rerender } = render(<DatePicker label="Due date" />);
      await userEvent.click(trigger());
      expect(screen.getByRole('grid')).toBeInTheDocument();
      rerender(<DatePicker label="Due date" disabled />);
      expect(trigger()).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByRole('grid')).toBeNull();
    });

    // The disabled state can arrive while a click is on its way to the day.
    it('ignores a day clicked as the field becomes disabled', async () => {
      const june = new Date(2026, 5, 10);
      const onChange = vi.fn();
      const { rerender } = render(
        <DatePicker label="Due date" defaultValue={june} onChange={onChange} />,
      );
      await userEvent.click(trigger());
      const day = screen.getByRole('button', { name: 'Mon Jun 15 2026' });
      document.addEventListener(
        'click',
        () =>
          rerender(
            <DatePicker label="Due date" defaultValue={june} onChange={onChange} disabled />,
          ),
        {
          capture: true,
          once: true,
        },
      );
      // Not `fireEvent`: it would hold the disabled render back until the click is over.
      day.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(onChange).not.toHaveBeenCalled();
    });

    // The calendar keeps its own selection while the field has no date.
    it('does not leave the ignored day selected in the calendar', async () => {
      const { rerender } = render(<DatePicker label="Due date" />);
      await userEvent.click(trigger());
      const day = screen.getByRole('button', { name: new Date().toDateString() });
      document.addEventListener('click', () => rerender(<DatePicker label="Due date" disabled />), {
        capture: true,
        once: true,
      });
      day.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      rerender(<DatePicker label="Due date" />);
      await userEvent.click(trigger());
      expect(screen.getByRole('grid')).toBeInTheDocument();
      expect(screen.queryByRole('button', { pressed: true })).toBeNull();
    });

    it('stays closed when re-enabled', async () => {
      const { rerender } = render(<DatePicker label="Due date" />);
      await userEvent.click(trigger());
      rerender(<DatePicker label="Due date" disabled />);
      rerender(<DatePicker label="Due date" />);
      expect(screen.queryByRole('grid')).toBeNull();
      await userEvent.click(trigger());
      expect(screen.getByRole('grid')).toBeInTheDocument();
    });
  });
});
