import { fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useClickOutside } from './useClickOutside.js';

interface AreaProps {
  active: boolean;
  onOutside: () => void;
}

// Passes a new array and a new callback on every render, as a caller that does
// not memoize them would.
function Area({ active, onOutside }: AreaProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  useClickOutside([triggerRef, panelRef], active, () => onOutside());
  return (
    <>
      <button type="button" ref={triggerRef}>
        Trigger
      </button>
      <div ref={panelRef}>
        <button type="button">Inside</button>
      </div>
      <button type="button">Outside</button>
    </>
  );
}

const press = (name: string) => fireEvent.pointerDown(screen.getByRole('button', { name }));

describe('useClickOutside', () => {
  it('calls onOutside when the pointer goes down outside every element', () => {
    const onOutside = vi.fn();
    render(<Area active onOutside={onOutside} />);
    press('Outside');
    expect(onOutside).toHaveBeenCalledOnce();
  });

  it.each(['Inside', 'Trigger'])('ignores a pointer press on %s', (name) => {
    const onOutside = vi.fn();
    render(<Area active onOutside={onOutside} />);
    press(name);
    expect(onOutside).not.toHaveBeenCalled();
  });

  it('ignores every press while inactive', () => {
    const onOutside = vi.fn();
    const { rerender } = render(<Area active onOutside={onOutside} />);
    rerender(<Area active={false} onOutside={onOutside} />);
    press('Outside');
    expect(onOutside).not.toHaveBeenCalled();
  });

  it('calls the onOutside of the latest render', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(<Area active onOutside={first} />);
    rerender(<Area active onOutside={second} />);
    press('Outside');
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
  });
});
