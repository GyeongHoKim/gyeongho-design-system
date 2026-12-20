import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { sketchPaints } from '../test/sketch.js';
import { InputOTP } from './InputOTP.js';

describe('InputOTP', () => {
  it('renders one cell per length', () => {
    render(<InputOTP length={4} aria-label="code" />);
    expect(screen.getByLabelText('Digit 1')).toBeInTheDocument();
    expect(screen.getByLabelText('Digit 4')).toBeInTheDocument();
    expect(screen.queryByLabelText('Digit 5')).not.toBeInTheDocument();
  });

  it('draws a decorative sketch behind every cell', () => {
    render(<InputOTP length={4} aria-label="code" />);
    for (const n of [1, 2, 3, 4]) {
      const cell = screen.getByLabelText(`Digit ${n}`).parentElement as HTMLElement;
      expect(cell.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      expect(sketchPaints(cell).strokes.size).toBeGreaterThan(0);
    }
  });

  it('fills sequentially and fires onComplete on the last digit', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onComplete = vi.fn();
    render(<InputOTP length={4} aria-label="code" onChange={onChange} onComplete={onComplete} />);
    await user.click(screen.getByLabelText('Digit 1'));
    await user.keyboard('1234');
    expect(onChange).toHaveBeenLastCalledWith('1234');
    expect(onComplete).toHaveBeenCalledWith('1234');
  });

  it('rejects non-numeric input in numeric mode', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<InputOTP length={4} aria-label="code" onChange={onChange} />);
    await user.click(screen.getByLabelText('Digit 1'));
    await user.keyboard('a1');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith('1');
  });

  it('deletes the last character on Backspace', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<InputOTP length={4} aria-label="code" onChange={onChange} />);
    await user.click(screen.getByLabelText('Digit 1'));
    await user.keyboard('12');
    await user.keyboard('{Backspace}');
    expect(onChange).toHaveBeenLastCalledWith('1');
  });

  it('distributes a pasted code across cells', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<InputOTP length={4} aria-label="code" onComplete={onComplete} />);
    const first = screen.getByLabelText('Digit 1');
    first.focus();
    await user.paste('9876');
    expect(onComplete).toHaveBeenCalledWith('9876');
  });

  it('disables every cell', () => {
    render(<InputOTP length={4} aria-label="code" disabled />);
    expect(screen.getByLabelText('Digit 1')).toBeDisabled();
    expect(screen.getByLabelText('Digit 4')).toBeDisabled();
  });

  it('shows a controlled value and only reports typing', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<InputOTP length={4} aria-label="code" value="12" onChange={onChange} />);
    expect(screen.getByLabelText('Digit 1')).toHaveValue('1');
    expect(screen.getByLabelText('Digit 2')).toHaveValue('2');
    await user.click(screen.getByLabelText('Digit 3'));
    await user.keyboard('5');
    expect(onChange).toHaveBeenLastCalledWith('125');
    expect(screen.getByLabelText('Digit 3')).toHaveValue('');
  });

  it.each([
    ['default', { defaultValue: '1a2-345' }],
    ['controlled', { value: '1a2-345' }],
  ])('cleans a %s value and cuts it to length', async (_, props) => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<InputOTP length={4} aria-label="code" onChange={onChange} {...props} />);
    for (const [index, digit] of ['1', '2', '3', '4'].entries()) {
      expect(screen.getByLabelText(`Digit ${index + 1}`)).toHaveValue(digit);
    }
    await user.click(screen.getByLabelText('Digit 4'));
    await user.keyboard('{Backspace}');
    expect(onChange).toHaveBeenLastCalledWith('123');
  });

  it('moves between cells with the arrow keys, Home and End', async () => {
    const user = userEvent.setup();
    render(<InputOTP length={4} aria-label="code" defaultValue="12" />);
    await user.click(screen.getByLabelText('Digit 2'));
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByLabelText('Digit 1')).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByLabelText('Digit 2')).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByLabelText('Digit 3')).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByLabelText('Digit 3')).toHaveFocus();
    await user.keyboard('{Home}');
    expect(screen.getByLabelText('Digit 1')).toHaveFocus();
  });

  it('replaces a filled digit in the middle of the code', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<InputOTP length={4} aria-label="code" defaultValue="1234" onChange={onChange} />);
    const second = screen.getByLabelText('Digit 2');
    await user.click(second);
    // user-event won't type over a selection when the input is at its maxLength,
    // so this fires what the browser reports after the digit is selected and retyped.
    fireEvent.change(second, { target: { value: '9' } });
    expect(onChange).toHaveBeenLastCalledWith('1934');
    expect(screen.getByLabelText('Digit 3')).toHaveFocus();
  });

  it('masks the cells like a password', () => {
    render(<InputOTP length={4} aria-label="code" mask />);
    expect(screen.getByLabelText('Digit 1')).toHaveAttribute('type', 'password');
  });

  it('accepts letters in text mode', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<InputOTP length={4} aria-label="code" mode="text" onChange={onChange} />);
    const first = screen.getByLabelText('Digit 1');
    expect(first).toHaveAttribute('inputmode', 'text');
    await user.click(first);
    await user.keyboard('a1');
    expect(onChange).toHaveBeenLastCalledWith('a1');
  });

  it('points a visible label at the first cell', async () => {
    const user = userEvent.setup();
    render(<InputOTP length={4} label="Verification code" />);
    expect(screen.getByRole('group', { name: 'Verification code' })).toBeInTheDocument();
    await user.click(screen.getByText('Verification code'));
    expect(screen.getByLabelText('Digit 1')).toHaveFocus();
  });

  it('points the label at the first cell in server-rendered HTML', () => {
    const container = document.createElement('div');
    container.innerHTML = renderToString(<InputOTP length={4} label="Verification code" />);
    const label = container.querySelector('label') as HTMLLabelElement;
    expect(label.control).toHaveAccessibleName('Digit 1');
  });
});
