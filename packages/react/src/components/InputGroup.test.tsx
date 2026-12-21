import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { CSSProperties } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { cssVars } from '../lib/cssVars.js';
import { expectPlaceholderRuleInstalled, placeholderColorOf } from '../test/placeholder.js';
import { InputGroup, InputGroupAddon, InputGroupInput } from './InputGroup.js';

describe('InputGroup', () => {
  it('renders addons alongside the bare input', () => {
    render(
      <InputGroup>
        <InputGroupAddon>https://</InputGroupAddon>
        <InputGroupInput aria-label="site" placeholder="example.com" />
        <InputGroupAddon>.com</InputGroupAddon>
      </InputGroup>,
    );
    expect(screen.getByText('https://')).toBeInTheDocument();
    expect(screen.getByText('.com')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'site' })).toBeInTheDocument();
  });

  it('renders a decorative sketch surface', () => {
    const { container } = render(
      <InputGroup>
        <InputGroupInput aria-label="q" />
      </InputGroup>,
    );
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelectorAll('svg path').length).toBeGreaterThan(0);
  });

  it('lets the user type into the input', async () => {
    const user = userEvent.setup();
    render(
      <InputGroup>
        <InputGroupInput aria-label="q" />
      </InputGroup>,
    );
    const input = screen.getByRole('textbox', { name: 'q' });
    await user.type(input, 'hello');
    expect(input).toHaveValue('hello');
  });

  it('disables the inner input when the group is disabled', () => {
    render(
      <InputGroup disabled>
        <InputGroupInput aria-label="q" />
      </InputGroup>,
    );
    expect(screen.getByRole('textbox', { name: 'q' })).toBeDisabled();
  });

  describe('placeholder colour (GHD-108)', () => {
    const c = cssVars.comp.inputGroup.text;

    it('paints the placeholder with the placeholder token', () => {
      render(
        <InputGroup>
          <InputGroupInput aria-label="Site" placeholder="example.com" />
        </InputGroup>,
      );
      const field = screen.getByRole('textbox', { name: 'Site' });
      expect(field).toHaveAttribute('data-ghds-placeholder', '');
      expect(placeholderColorOf(field)).toBe(c.placeholder);
      expectPlaceholderRuleInstalled();
    });

    it('switches the placeholder to the disabled token when disabled at runtime', () => {
      const ui = (disabled: boolean) => (
        <InputGroup>
          <InputGroupInput aria-label="Site" placeholder="x" disabled={disabled} />
        </InputGroup>
      );
      const { rerender } = render(ui(false));
      rerender(ui(true));
      expect(placeholderColorOf(screen.getByRole('textbox', { name: 'Site' }))).toBe(c.disabled);
    });

    it('uses the disabled token when only the group is disabled', () => {
      render(
        <InputGroup disabled>
          <InputGroupInput aria-label="Site" placeholder="x" />
        </InputGroup>,
      );
      expect(placeholderColorOf(screen.getByRole('textbox', { name: 'Site' }))).toBe(c.disabled);
    });

    it("keeps the consumer's style next to the placeholder colour", () => {
      render(
        <InputGroup>
          <InputGroupInput aria-label="Site" placeholder="x" style={{ letterSpacing: '1px' }} />
        </InputGroup>,
      );
      const field = screen.getByRole('textbox', { name: 'Site' });
      expect(field.style.letterSpacing).toBe('1px');
      expect(placeholderColorOf(field)).toBe(c.placeholder);
    });

    it('lets the consumer override the placeholder colour through style', () => {
      render(
        <InputGroup>
          <InputGroupInput
            aria-label="Site"
            placeholder="x"
            style={{ '--ghds-placeholder-color': 'red' } as CSSProperties}
          />
        </InputGroup>,
      );
      const field = screen.getByRole('textbox', { name: 'Site' });
      expect(field.style.getPropertyValue('--ghds-placeholder-color')).toBe('red');
    });
  });

  it('keeps a forwarded callback ref attached across re-renders', () => {
    const ref = vi.fn();
    const { rerender } = render(
      <InputGroup>
        <InputGroupInput aria-label="Amount" ref={ref} />
      </InputGroup>,
    );
    rerender(
      <InputGroup>
        <InputGroupInput aria-label="Amount" ref={ref} placeholder="Changed" />
      </InputGroup>,
    );
    expect(ref).toHaveBeenCalledTimes(1);
    expect(ref).toHaveBeenCalledWith(screen.getByRole('textbox'));
  });

  it('runs the cleanup a forwarded callback ref returns on unmount', () => {
    const cleanup = vi.fn();
    const ref = vi.fn(() => cleanup);
    const { unmount } = render(
      <InputGroup>
        <InputGroupInput aria-label="Amount" ref={ref} />
      </InputGroup>,
    );
    unmount();
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(ref).toHaveBeenCalledTimes(1);
  });
});
