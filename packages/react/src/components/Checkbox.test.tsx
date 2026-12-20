import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { cssVars } from '../lib/cssVars.js';
import { expectDecorativeSketchLayer, sketchPaints } from '../test/sketch.js';
import { Checkbox } from './Checkbox.js';

describe('Checkbox', () => {
  it('associates the label with the input', () => {
    render(<Checkbox label="Subscribe" />);
    expect(screen.getByLabelText('Subscribe')).toBeInTheDocument();
  });

  it('draws a decorative sketch box in its own stacking context', () => {
    const { container } = render(<Checkbox label="Subscribe" />);
    expectDecorativeSketchLayer(container);
  });

  it('toggles uncontrolled via click', async () => {
    const user = userEvent.setup();
    render(<Checkbox label="Subscribe" />);
    const field = screen.getByLabelText('Subscribe') as HTMLInputElement;
    expect(field.checked).toBe(false);
    await user.click(field);
    expect(field.checked).toBe(true);
  });

  it('is keyboard operable via Space', async () => {
    const user = userEvent.setup();
    render(<Checkbox label="Subscribe" />);
    await user.tab();
    const field = screen.getByLabelText('Subscribe') as HTMLInputElement;
    expect(field).toHaveFocus();
    await user.keyboard(' ');
    expect(field.checked).toBe(true);
  });

  it('respects a controlled checked value', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Checkbox label="Subscribe" checked={false} onChange={onChange} />);
    const field = screen.getByLabelText('Subscribe') as HTMLInputElement;
    await user.click(field);
    expect(onChange).toHaveBeenCalledTimes(1);
    // Controlled: the caller didn't update `checked`, so it stays false.
    expect(field.checked).toBe(false);
  });

  it('shows the indeterminate mark and clears the DOM property when set', () => {
    const { rerender } = render(<Checkbox label="Select all" indeterminate />);
    const field = screen.getByLabelText('Select all') as HTMLInputElement;
    expect(field.indeterminate).toBe(true);

    rerender(<Checkbox label="Select all" indeterminate={false} />);
    expect(field.indeterminate).toBe(false);
  });

  it('disables the field', async () => {
    const user = userEvent.setup();
    render(<Checkbox label="Locked" disabled />);
    const field = screen.getByLabelText('Locked') as HTMLInputElement;
    expect(field).toBeDisabled();
    await user.click(field);
    expect(field.checked).toBe(false);
  });

  // GHD-97: an indeterminate checkbox drew its white mark on the white unchecked
  // fill (1:1). The mixed state uses the checked palette, like native controls.
  describe('indeterminate palette (GHD-97)', () => {
    const c = cssVars.comp.checkbox;

    it('fills an unchecked indeterminate box with the checked fill and outline', () => {
      const { container } = render(<Checkbox label="Select all" indeterminate />);
      const { fills, strokes } = sketchPaints(container);
      expect(fills).toEqual(new Set([c.bg.checked.default]));
      expect(strokes).toEqual(new Set([c.stroke.checked]));
    });

    it('uses the checked disabled fill when disabled and indeterminate', () => {
      const { container } = render(<Checkbox label="Select all" indeterminate disabled />);
      expect(sketchPaints(container).fills).toEqual(new Set([c.bg.checked.disabled]));
    });

    it('keeps the unchecked palette once a click clears indeterminate', async () => {
      const user = userEvent.setup();
      const emitted: boolean[] = [];
      const { container } = render(
        <Checkbox
          label="Select all"
          indeterminate
          checked={false}
          onChange={(event) => emitted.push(event.target.checked)}
        />,
      );
      await user.click(screen.getByLabelText('Select all'));
      // The emitted value is the native toggle of `checked`, not the mixed state.
      expect(emitted).toEqual([true]);
      expect(sketchPaints(container).fills).toEqual(new Set([c.bg.unchecked.default]));
    });
  });

  it('outlines the box in the hover stroke while hovered', async () => {
    const user = userEvent.setup();
    const { container } = render(<Checkbox label="Subscribe" />);
    const hover = cssVars.comp.checkbox.stroke.hover;
    expect(sketchPaints(container).strokes).not.toContain(hover);
    await user.hover(screen.getByLabelText('Subscribe'));
    expect(sketchPaints(container).strokes).toContain(hover);
    await user.unhover(screen.getByLabelText('Subscribe'));
    expect(sketchPaints(container).strokes).not.toContain(hover);
  });
});
