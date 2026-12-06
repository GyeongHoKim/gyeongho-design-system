import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { cssVars } from '../lib/cssVars.js';
import { FormField } from './FormField.js';
import { Input } from './Input.js';

describe('Input', () => {
  it('associates the label with the input', () => {
    render(<Input label="Email" />);
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
  });

  it('accepts typed text', async () => {
    const user = userEvent.setup();
    render(<Input label="Name" />);
    const field = screen.getByLabelText('Name');
    await user.type(field, 'Ada');
    expect(field).toHaveValue('Ada');
  });

  it('renders a decorative sketch box', () => {
    const { container } = render(<Input label="City" />);
    expect(container.querySelectorAll('svg path').length).toBeGreaterThan(0);
  });

  it('isolates the sketch layer in its own stacking context', () => {
    // Regression (GHD-44): the sketch surface paints at `z-index: -1` and must
    // stay scoped to the control, or an opaque-background ancestor paints over it.
    const { container } = render(<Input label="City" />);
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg?.parentElement).toHaveStyle({ isolation: 'isolate' });
  });

  it('marks the field invalid and announces the error', () => {
    render(<Input label="Email" error="Required" />);
    const field = screen.getByLabelText('Email');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Required');
    expect(field).toHaveAttribute('aria-describedby', alert.id);
  });

  it('disables the field', async () => {
    const user = userEvent.setup();
    render(<Input label="Locked" disabled />);
    const field = screen.getByLabelText('Locked');
    expect(field).toBeDisabled();
    await user.type(field, 'x');
    expect(field).toHaveValue('');
  });

  it('reads id/aria-invalid/aria-describedby from a wrapping FormField', () => {
    render(
      <FormField label="Email" error="Required">
        <Input />
      </FormField>,
    );
    const field = screen.getByLabelText('Email');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAttribute('aria-describedby', screen.getByRole('alert').id);
  });

  it('remains unaffected by FormField when not wrapped (regression guard)', () => {
    render(<Input label="Email" error="Required" />);
    const field = screen.getByLabelText('Email');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Required');
  });

  describe('placeholder colour (GHD-108)', () => {
    const colorVar = (el: HTMLElement) => el.style.getPropertyValue('--ghds-placeholder-color');

    it('paints the placeholder with the placeholder token', () => {
      render(<Input label="Email" placeholder="you@example.com" />);
      const field = screen.getByLabelText('Email');
      expect(field).toHaveAttribute('data-ghds-placeholder', '');
      expect(colorVar(field)).toBe(cssVars.comp.input.text.placeholder);
      expect(document.querySelector('style')?.textContent).toContain(
        '[data-ghds-placeholder]::placeholder',
      );
    });

    it('switches the placeholder to the disabled token when disabled at runtime', () => {
      const { rerender } = render(<Input label="Email" placeholder="x" />);
      rerender(<Input label="Email" placeholder="x" disabled />);
      expect(colorVar(screen.getByLabelText('Email'))).toBe(cssVars.comp.input.text.disabled);
    });
  });

  it('keeps a forwarded callback ref attached across re-renders', () => {
    const ref = vi.fn();
    const { rerender } = render(<Input label="Name" ref={ref} />);
    rerender(<Input label="Name" ref={ref} placeholder="Changed" />);
    expect(ref).toHaveBeenCalledTimes(1);
    expect(ref).toHaveBeenCalledWith(screen.getByRole('textbox'));
  });

  it('runs the cleanup a forwarded callback ref returns on unmount', () => {
    const cleanup = vi.fn();
    const ref = vi.fn(() => cleanup);
    const { unmount } = render(<Input label="Name" ref={ref} />);
    unmount();
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(ref).toHaveBeenCalledTimes(1);
  });
});
