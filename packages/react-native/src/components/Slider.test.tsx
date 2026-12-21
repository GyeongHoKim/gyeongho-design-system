import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { fireAccessibilityAction } from '../test/native-a11y.js';
import { fireLayout, lightTheme, renderWithTheme } from '../test-utils.js';
import { Slider, type SliderProps } from './Slider.js';

// react-native-web never calls onAccessibilityAction, so the Box double keeps
// the handler for fireAccessibilityAction. The slider track is a FocusableBox.
vi.mock('../theme/primitives.js', async (importOriginal) => {
  const { NativeA11yBox } = await import('../test/native-a11y.js');
  return {
    ...(await importOriginal<typeof import('../theme/primitives.js')>()),
    Box: NativeA11yBox,
    FocusableBox: NativeA11yBox,
  };
});

describe('Slider', () => {
  it('renders its label with the adjustable role', () => {
    renderWithTheme(<Slider label="Volume" />);
    expect(screen.getByRole('slider', { name: 'Volume' })).toBeInTheDocument();
  });

  it('defaults min/max/step to 0/100/1 and starts at min when uncontrolled', () => {
    renderWithTheme(<Slider label="Volume" />);
    const field = screen.getByRole('slider', { name: 'Volume' });
    expect(field).toHaveAttribute('aria-valuemin', '0');
    expect(field).toHaveAttribute('aria-valuemax', '100');
    expect(field).toHaveAttribute('aria-valuenow', '0');
  });

  it('exposes aria-valuemin/max/now from custom min/max/value', () => {
    renderWithTheme(<Slider label="Volume" min={0} max={10} value={4} />);
    const field = screen.getByRole('slider', { name: 'Volume' });
    expect(field).toHaveAttribute('aria-valuemin', '0');
    expect(field).toHaveAttribute('aria-valuemax', '10');
    expect(field).toHaveAttribute('aria-valuenow', '4');
  });

  it('starts at defaultValue when uncontrolled', () => {
    renderWithTheme(<Slider label="Volume" defaultValue={35} />);
    expect(screen.getByRole('slider', { name: 'Volume' })).toHaveAttribute('aria-valuenow', '35');
  });

  it('reflects a disabled state', () => {
    renderWithTheme(<Slider label="Volume" disabled />);
    expect(screen.getByRole('slider', { name: 'Volume' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('associates its visible label with the slider (GHD-106)', () => {
    renderWithTheme(<Slider label="Volume" />);
    const slider = screen.getByRole('slider', { name: 'Volume' });
    const labelId = slider.getAttribute('aria-labelledby') ?? '';
    expect(document.getElementById(labelId)).toHaveTextContent('Volume');
  });

  it('announces a value outside min and max as the nearest bound', () => {
    renderWithTheme(<Slider label="Volume" value={150} max={100} />);
    expect(screen.getByRole('slider', { name: 'Volume' })).toHaveAttribute('aria-valuenow', '100');
  });
});

describe('Slider drag', () => {
  const TRACK_WIDTH = 200;
  const { thumbSize } = lightTheme.sliderDimensions;

  // The thumb's centre travels from thumbSize / 2 to TRACK_WIDTH - thumbSize / 2.
  // jsdom puts every element at the origin, so this is also the clientX.
  const xFor = (value: number) => thumbSize / 2 + (value / 100) * (TRACK_WIDTH - thumbSize);

  const drag = (slider: HTMLElement, from: number, to: number) => {
    fireEvent.mouseDown(slider, { button: 0, clientX: xFor(from) });
    fireEvent.mouseMove(slider, { button: 0, buttons: 1, clientX: xFor(to) });
    fireEvent.mouseUp(slider, { button: 0, clientX: xFor(to) });
  };

  const renderSlider = (props: Partial<SliderProps> = {}) => {
    const onValueChange = vi.fn();
    renderWithTheme(
      <Slider label="Volume" onValueChange={onValueChange} testID="slider" {...props} />,
    );
    fireLayout('slider', { width: TRACK_WIDTH, height: thumbSize });
    return { slider: screen.getByRole('slider', { name: 'Volume' }), onValueChange };
  };

  it('moves an uncontrolled slider to the dragged value', () => {
    const { slider, onValueChange } = renderSlider();
    drag(slider, 0, 60);
    expect(slider).toHaveAttribute('aria-valuenow', '60');
    expect(onValueChange).toHaveBeenLastCalledWith(60);
  });

  it('rounds the dragged value to the step', () => {
    const { slider, onValueChange } = renderSlider({ step: 10 });
    drag(slider, 0, 37);
    expect(onValueChange).toHaveBeenLastCalledWith(40);
    expect(slider).toHaveAttribute('aria-valuenow', '40');
  });

  it('reports the drag but keeps a controlled value', () => {
    const { slider, onValueChange } = renderSlider({ value: 20 });
    drag(slider, 20, 80);
    expect(onValueChange).toHaveBeenLastCalledWith(80);
    expect(slider).toHaveAttribute('aria-valuenow', '20');
  });

  it('ignores a drag while disabled', () => {
    const { slider, onValueChange } = renderSlider({ disabled: true });
    drag(slider, 0, 60);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(slider).toHaveAttribute('aria-valuenow', '0');
  });
});

describe('Slider accessibility actions', () => {
  const renderSlider = (props: Partial<SliderProps> = {}) => {
    const onValueChange = vi.fn();
    renderWithTheme(
      <Slider label="Volume" onValueChange={onValueChange} testID="slider" {...props} />,
    );
    return { slider: screen.getByRole('slider', { name: 'Volume' }), onValueChange };
  };

  it('steps the value up and down', () => {
    const { slider, onValueChange } = renderSlider({ defaultValue: 50, step: 10 });
    fireAccessibilityAction('slider', 'increment');
    expect(slider).toHaveAttribute('aria-valuenow', '60');
    fireAccessibilityAction('slider', 'decrement');
    fireAccessibilityAction('slider', 'decrement');
    expect(slider).toHaveAttribute('aria-valuenow', '40');
    expect(onValueChange).toHaveBeenLastCalledWith(40);
  });

  it('stops at the bounds', () => {
    const { slider } = renderSlider({ defaultValue: 95, step: 10 });
    fireAccessibilityAction('slider', 'increment');
    expect(slider).toHaveAttribute('aria-valuenow', '100');
  });

  it('ignores the actions while disabled', () => {
    const { slider, onValueChange } = renderSlider({ defaultValue: 50, disabled: true });
    fireAccessibilityAction('slider', 'increment');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(slider).toHaveAttribute('aria-valuenow', '50');
  });
});
