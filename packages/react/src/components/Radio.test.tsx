import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { cssVars } from '../lib/cssVars.js';
import { expectDecorativeSketchLayer, sketchPaints } from '../test/sketch.js';
import { Radio } from './Radio.js';

describe('Radio', () => {
  it('associates the label with the input', () => {
    render(<Radio label="Small" value="sm" />);
    expect(screen.getByLabelText('Small')).toBeInTheDocument();
  });

  it('draws a decorative sketch ring in its own stacking context', () => {
    const { container } = render(<Radio label="Small" value="sm" />);
    expectDecorativeSketchLayer(container);
  });

  it('toggles uncontrolled via click', async () => {
    const user = userEvent.setup();
    render(<Radio label="Small" value="sm" />);
    const field = screen.getByLabelText('Small') as HTMLInputElement;
    expect(field.checked).toBe(false);
    await user.click(field);
    expect(field.checked).toBe(true);
  });

  it('is keyboard operable via Space', async () => {
    const user = userEvent.setup();
    render(<Radio label="Small" value="sm" />);
    await user.tab();
    const field = screen.getByLabelText('Small') as HTMLInputElement;
    expect(field).toHaveFocus();
    await user.keyboard(' ');
    expect(field.checked).toBe(true);
  });

  it('disables the field', () => {
    render(<Radio label="Small" value="sm" disabled />);
    expect(screen.getByLabelText('Small')).toBeDisabled();
  });

  it('outlines the ring in the hover stroke while hovered', async () => {
    const user = userEvent.setup();
    const { container } = render(<Radio label="Small" value="sm" />);
    const hover = cssVars.comp.radio.stroke.hover;
    expect(sketchPaints(container).strokes).not.toContain(hover);
    await user.hover(screen.getByLabelText('Small'));
    expect(sketchPaints(container).strokes).toContain(hover);
    await user.unhover(screen.getByLabelText('Small'));
    expect(sketchPaints(container).strokes).not.toContain(hover);
  });
});
