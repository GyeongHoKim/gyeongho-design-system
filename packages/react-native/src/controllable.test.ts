import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useControllableState } from './controllable.js';

interface Props {
  value: number | undefined;
  defaultValue?: number;
  onChange?: (next: number) => void;
}

function renderState(initialProps: Props) {
  return renderHook((props: Props) => useControllableState(props), { initialProps });
}

describe('useControllableState', () => {
  it('starts at defaultValue and moves when uncontrolled', () => {
    const onChange = vi.fn();
    const { result } = renderState({ value: undefined, defaultValue: 1, onChange });
    expect(result.current[0]).toBe(1);
    act(() => result.current[1](2));
    expect(result.current[0]).toBe(2);
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('starts undefined without a defaultValue', () => {
    const { result } = renderState({ value: undefined });
    expect(result.current[0]).toBeUndefined();
  });

  it('reports the next value but keeps showing the controlled one', () => {
    const onChange = vi.fn();
    const { result, rerender } = renderState({ value: 1, defaultValue: 5, onChange });
    expect(result.current[0]).toBe(1);
    act(() => result.current[1](2));
    expect(onChange).toHaveBeenCalledWith(2);
    expect(result.current[0]).toBe(1);
    rerender({ value: 2, onChange });
    expect(result.current[0]).toBe(2);
  });

  it('treats 0 as a controlled value', () => {
    const { result } = renderState({ value: 0, defaultValue: 5 });
    act(() => result.current[1](3));
    expect(result.current[0]).toBe(0);
  });

  it('keeps the setter between renders while control and onChange stay the same', () => {
    const onChange = vi.fn();
    const { result, rerender } = renderState({ value: undefined, defaultValue: 1, onChange });
    const first = result.current[1];
    act(() => first(2));
    rerender({ value: undefined, defaultValue: 1, onChange });
    expect(result.current[1]).toBe(first);
  });
});
