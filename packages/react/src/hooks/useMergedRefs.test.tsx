import { render } from '@testing-library/react';
import type { Ref } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useMergedRefs } from './useMergedRefs.js';

interface BoxProps {
  first: Ref<HTMLDivElement>;
  second?: Ref<HTMLDivElement>;
  label: string;
}

function Box({ first, second, label }: BoxProps) {
  const ref = useMergedRefs(first, second);
  return <div ref={ref}>{label}</div>;
}

describe('useMergedRefs', () => {
  it('hands the node to every ref', () => {
    const callbackRef = vi.fn();
    const objectRef = { current: null as HTMLDivElement | null };
    const { getByText } = render(<Box first={callbackRef} second={objectRef} label="box" />);
    const node = getByText('box');
    expect(callbackRef).toHaveBeenCalledWith(node);
    expect(objectRef.current).toBe(node);
  });

  it('does not call a callback ref again when the component rerenders', () => {
    const callbackRef = vi.fn();
    const { rerender } = render(<Box first={callbackRef} label="first" />);
    expect(callbackRef).toHaveBeenCalledTimes(1);
    rerender(<Box first={callbackRef} label="second" />);
    expect(callbackRef).toHaveBeenCalledTimes(1);
  });

  it('moves the node to a new ref when the caller swaps refs', () => {
    const before = { current: null as HTMLDivElement | null };
    const after = { current: null as HTMLDivElement | null };
    const { rerender, getByText } = render(<Box first={before} label="box" />);
    rerender(<Box first={after} label="box" />);
    expect(before.current).toBeNull();
    expect(after.current).toBe(getByText('box'));
  });

  it('runs the cleanup a callback ref returns on unmount', () => {
    const cleanup = vi.fn();
    const callbackRef = vi.fn(() => cleanup);
    const { unmount } = render(<Box first={callbackRef} label="box" />);
    unmount();
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(callbackRef).toHaveBeenCalledTimes(1);
  });
});
