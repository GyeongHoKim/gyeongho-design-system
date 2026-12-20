import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { cssVars } from '../lib/cssVars.js';
import { sketchPaints } from '../test/sketchPaints.js';
import { Slider } from './Slider.js';

describe('Slider', () => {
  it('associates the label with the input', () => {
    render(<Slider label="Volume" />);
    expect(screen.getByLabelText('Volume')).toBeInTheDocument();
  });

  it('exposes the implicit slider role', () => {
    render(<Slider label="Volume" />);
    expect(screen.getByRole('slider', { name: 'Volume' })).toBeInTheDocument();
  });

  it('renders a decorative sketch rail', () => {
    const { container } = render(<Slider label="Volume" />);
    expect(container.querySelectorAll('svg path').length).toBeGreaterThan(0);
  });

  it('isolates the sketch layer in its own stacking context', () => {
    // Regression (GHD-44): the sketch surface paints at `z-index: -1` and must
    // stay scoped to the control, or an opaque-background ancestor paints over it.
    const { container } = render(<Slider label="Volume" />);
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg?.parentElement).toHaveStyle({ isolation: 'isolate' });
  });

  // jsdom does not derive aria-valuenow/min/max from a range input's value/min/max
  // (a browser does), so they are not asserted here.
  it('defaults min/max/step to 0/100/1', () => {
    render(<Slider label="Volume" />);
    const field = screen.getByRole('slider') as HTMLInputElement;
    expect(field.min).toBe('0');
    expect(field.max).toBe('100');
    expect(field.step).toBe('1');
  });

  it('reaches custom min/max/step as native attributes', () => {
    render(<Slider label="Volume" min={10} max={20} step={5} />);
    const field = screen.getByRole('slider') as HTMLInputElement;
    expect(field.min).toBe('10');
    expect(field.max).toBe('20');
    expect(field.step).toBe('5');
  });

  it('updates uncontrolled via change, moving the native value', () => {
    render(<Slider label="Volume" defaultValue={20} />);
    const field = screen.getByRole('slider') as HTMLInputElement;
    expect(field.value).toBe('20');
    fireEvent.change(field, { target: { value: '60' } });
    expect(field.value).toBe('60');
  });

  it('calls onChange for a controlled value', () => {
    const onChange = vi.fn();
    render(<Slider label="Volume" value={30} onChange={onChange} />);
    const field = screen.getByRole('slider') as HTMLInputElement;
    fireEvent.change(field, { target: { value: '70' } });
    expect(onChange).toHaveBeenCalled();
    // jsdom keeps the raw .value write, so the controlled value itself is not checked here.
  });

  it('is keyboard-focusable and honors the step attribute via stepUp()', async () => {
    // jsdom doesn't step a range input on Arrow keys; the KeyboardInteraction story covers that.
    const user = userEvent.setup();
    render(<Slider label="Volume" defaultValue={50} step={5} />);
    await user.tab();
    const field = screen.getByRole('slider') as HTMLInputElement;
    expect(field).toHaveFocus();
    field.stepUp();
    expect(field.value).toBe('55');
  });

  it('disables the field', () => {
    render(<Slider label="Volume" disabled />);
    expect(screen.getByRole('slider', { name: 'Volume' })).toBeDisabled();
  });

  it('forwards a ref to the native input', () => {
    const ref = createRef<HTMLInputElement>();
    render(<Slider label="Volume" ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
  });

  it('strokes the thumb with the hover token while hovered and not focused', async () => {
    const user = userEvent.setup();
    const { container } = render(<Slider label="Volume" />);
    const field = screen.getByRole('slider', { name: 'Volume' });
    const { hover, focus } = cssVars.comp.slider.thumb.stroke;
    expect(sketchPaints(container, 'stroke')).not.toContain(hover);

    await user.hover(field);
    expect(sketchPaints(container, 'stroke')).toContain(hover);

    await user.tab();
    expect(sketchPaints(container, 'stroke')).toContain(focus);
    expect(sketchPaints(container, 'stroke')).not.toContain(hover);
  });
});
