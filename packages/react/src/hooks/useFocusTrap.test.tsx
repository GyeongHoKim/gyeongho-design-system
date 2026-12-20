import { act, fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useFocusTrap } from './useFocusTrap.js';

interface TrapProps {
  active: boolean;
  onEscape?: () => void;
  children?: ReactNode;
}

function Trap({ active, onEscape = () => {}, children }: TrapProps) {
  const { containerRef, onKeyDown } = useFocusTrap<HTMLDivElement>(active, onEscape);
  return (
    <>
      <button type="button">Before</button>
      <div ref={containerRef} role="dialog" aria-label="Trap" tabIndex={-1} onKeyDown={onKeyDown}>
        {children}
      </div>
      <button type="button">After</button>
    </>
  );
}

const twoButtons = (
  <>
    <button type="button">First</button>
    <button type="button">Last</button>
  </>
);

describe('useFocusTrap', () => {
  afterEach(() => {
    document.body.style.overflow = '';
  });

  it('focuses the first focusable element when it turns on', () => {
    render(<Trap active>{twoButtons}</Trap>);
    expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
  });

  it('focuses the container when it holds nothing focusable', () => {
    render(<Trap active />);
    expect(screen.getByRole('dialog')).toHaveFocus();
  });

  it('wraps Tab from the last element to the first', async () => {
    render(<Trap active>{twoButtons}</Trap>);
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Last' })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
  });

  it('wraps Shift+Tab from the first element to the last', async () => {
    render(<Trap active>{twoButtons}</Trap>);
    await userEvent.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Last' })).toHaveFocus();
  });

  // Clicking a non-focusable part of the panel moves focus to the container itself.
  it('wraps Shift+Tab from the container to the last element', async () => {
    render(<Trap active>{twoButtons}</Trap>);
    act(() => screen.getByRole('dialog').focus());
    await userEvent.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Last' })).toHaveFocus();
  });

  it('keeps focus on the container when Tab has nowhere to go inside it', async () => {
    render(<Trap active />);
    await userEvent.tab();
    expect(screen.getByRole('dialog')).toHaveFocus();
  });

  it('locks body scroll while on and restores the previous value afterwards', () => {
    document.body.style.overflow = 'scroll';
    const { rerender } = render(<Trap active />);
    expect(document.body.style.overflow).toBe('hidden');
    rerender(<Trap active={false} />);
    expect(document.body.style.overflow).toBe('scroll');
  });

  it('returns focus to the element that had it before', () => {
    const { rerender } = render(<Trap active={false}>{twoButtons}</Trap>);
    const opener = screen.getByRole('button', { name: 'Before' });
    act(() => opener.focus());
    rerender(<Trap active>{twoButtons}</Trap>);
    expect(opener).not.toHaveFocus();
    rerender(<Trap active={false}>{twoButtons}</Trap>);
    expect(opener).toHaveFocus();
  });

  it('calls onEscape on Escape', async () => {
    const onEscape = vi.fn();
    render(<Trap active onEscape={onEscape} />);
    await userEvent.keyboard('{Escape}');
    expect(onEscape).toHaveBeenCalledOnce();
  });

  it('calls the onEscape of the latest render', async () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(<Trap active onEscape={first} />);
    rerender(<Trap active onEscape={second} />);
    await userEvent.keyboard('{Escape}');
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
  });

  // An input method uses Escape to cancel the text it is composing.
  it.each([{ isComposing: true }, { keyCode: 229 }])(
    'ignores Escape during an IME composition, with %o',
    (composing) => {
      const onEscape = vi.fn();
      render(
        <Trap active onEscape={onEscape}>
          <input aria-label="Name" />
        </Trap>,
      );
      const field = screen.getByRole('textbox', { name: 'Name' });
      fireEvent.keyDown(field, { key: 'Escape', ...composing });
      expect(onEscape).not.toHaveBeenCalled();
      fireEvent.keyDown(field, { key: 'Escape' });
      expect(onEscape).toHaveBeenCalledOnce();
    },
  );
});
