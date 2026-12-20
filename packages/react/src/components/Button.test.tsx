import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectDecorativeSketchLayer } from '../test/sketch.js';
import { Button } from './Button.js';

describe('Button', () => {
  it('renders an accessible button with its label', () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('draws a decorative sketch outline behind the label, in its own stacking context', () => {
    const { container } = render(<Button>Draw</Button>);
    expectDecorativeSketchLayer(container);
  });

  it('fires onClick when activated', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Go</Button>);
    await user.click(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('is keyboard operable', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Enter</Button>);
    await user.tab();
    expect(screen.getByRole('button', { name: 'Enter' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalled();
  });

  it('does not fire onClick when disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Nope
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Nope' });
    expect(button).toBeDisabled();
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('exposes the variant via a data attribute', () => {
    render(<Button variant="danger">Delete</Button>);
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveAttribute(
      'data-variant',
      'danger',
    );
  });

  it('renders as the slotted element with asChild', () => {
    render(
      <Button asChild>
        <a href="/next">Go to next page</a>
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'Go to next page' });
    expect(link).toHaveAttribute('href', '/next');
    expect(link.querySelector('svg')).not.toBeNull();
  });

  it('marks a disabled asChild link aria-disabled and blocks navigation', async () => {
    const onClick = vi.fn();
    render(
      <Button asChild disabled>
        <a href="/next" onClick={onClick}>
          Go to next page
        </a>
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'Go to next page' });
    expect(link).toHaveAttribute('aria-disabled', 'true');
    // `fireEvent` returns false when the default action (navigation) was prevented.
    expect(fireEvent.click(link)).toBe(false);
    expect(fireEvent(link, new MouseEvent('auxclick', { bubbles: true, cancelable: true }))).toBe(
      false,
    );
    await userEvent.click(link);
    expect(onClick).not.toHaveBeenCalled();
    link.focus();
    await userEvent.keyboard('{Enter}');
    expect(onClick).not.toHaveBeenCalled();
  });

  it("suppresses the child's own capture handlers when a disabled asChild link is clicked", () => {
    const onClickCapture = vi.fn();
    const onAuxClickCapture = vi.fn();
    render(
      <Button asChild disabled>
        <a href="/next" onClickCapture={onClickCapture} onAuxClickCapture={onAuxClickCapture}>
          Go to next page
        </a>
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'Go to next page' });
    expect(fireEvent.click(link)).toBe(false);
    expect(fireEvent(link, new MouseEvent('auxclick', { bubbles: true, cancelable: true }))).toBe(
      false,
    );
    expect(onClickCapture).not.toHaveBeenCalled();
    expect(onAuxClickCapture).not.toHaveBeenCalled();
  });

  it("keeps the child's own capture handlers on an enabled asChild link", () => {
    const onClickCapture = vi.fn((event: React.MouseEvent) => event.preventDefault());
    render(
      <Button asChild>
        <a href="/next" onClickCapture={onClickCapture}>
          Go to next page
        </a>
      </Button>,
    );
    fireEvent.click(screen.getByRole('link', { name: 'Go to next page' }));
    expect(onClickCapture).toHaveBeenCalledTimes(1);
  });

  it('lets an enabled asChild link activate normally', async () => {
    const onClick = vi.fn((event: React.MouseEvent) => event.preventDefault());
    render(
      <Button asChild>
        <a href="/next" onClick={onClick}>
          Go to next page
        </a>
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'Go to next page' });
    expect(link).not.toHaveAttribute('aria-disabled');
    await userEvent.click(link);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not call a forwarded callback ref again when it rerenders', () => {
    const ref = vi.fn();
    const { rerender } = render(<Button ref={ref}>Save</Button>);
    rerender(<Button ref={ref}>Saved</Button>);
    expect(ref).toHaveBeenCalledTimes(1);
    expect(ref).toHaveBeenCalledWith(screen.getByRole('button', { name: 'Saved' }));
  });
});
