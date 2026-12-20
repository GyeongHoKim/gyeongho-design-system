import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { cssVars } from '../lib/cssVars.js';
import { sketchPaints } from '../test/sketchPaints.js';
import { Checkbox } from './Checkbox.js';

describe('Checkbox', () => {
  it('associates the label with the input', () => {
    render(<Checkbox label="Subscribe" />);
    expect(screen.getByLabelText('Subscribe')).toBeInTheDocument();
  });

  it('renders a decorative sketch box', () => {
    const { container } = render(<Checkbox label="Subscribe" />);
    expect(container.querySelectorAll('svg path').length).toBeGreaterThan(0);
  });

  it('isolates the sketch layer in its own stacking context', () => {
    // Regression (GHD-44): the sketch surface paints at `z-index: -1` and must
    // stay scoped to the control, or an opaque-background ancestor paints over it.
    const { container } = render(<Checkbox label="Subscribe" />);
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg?.parentElement).toHaveStyle({ isolation: 'isolate' });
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

    /** The fill and outline colours of the sketch box. */
    function boxColors(container: HTMLElement): {
      fill: Set<string | null>;
      stroke: Set<string | null>;
    } {
      const svg = container.querySelector('svg');
      expect(svg).not.toBeNull();
      const paths = Array.from(svg?.querySelectorAll('path') ?? []);
      return {
        fill: new Set(paths.map((p) => p.getAttribute('fill')).filter((v) => v !== 'none')),
        stroke: new Set(
          paths
            .filter((p) => p.getAttribute('fill') === 'none')
            .map((p) => p.getAttribute('stroke')),
        ),
      };
    }

    it('fills an unchecked indeterminate box with the checked fill and outline', () => {
      const { container } = render(<Checkbox label="Select all" indeterminate />);
      const colors = boxColors(container);
      expect(colors.fill).toEqual(new Set([c.bg.checked.default]));
      expect(colors.stroke).toEqual(new Set([c.stroke.checked]));
    });

    it('uses the checked disabled fill when disabled and indeterminate', () => {
      const { container } = render(<Checkbox label="Select all" indeterminate disabled />);
      expect(boxColors(container).fill).toEqual(new Set([c.bg.checked.disabled]));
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
      expect(boxColors(container).fill).toEqual(new Set([c.bg.unchecked.default]));
    });
  });

  it('outlines the box in the hover stroke while hovered', async () => {
    const user = userEvent.setup();
    const { container } = render(<Checkbox label="Subscribe" />);
    const hover = cssVars.comp.checkbox.stroke.hover;
    expect(sketchPaints(container, 'stroke')).not.toContain(hover);
    await user.hover(screen.getByLabelText('Subscribe'));
    expect(sketchPaints(container, 'stroke')).toContain(hover);
    await user.unhover(screen.getByLabelText('Subscribe'));
    expect(sketchPaints(container, 'stroke')).not.toContain(hover);
  });
});
