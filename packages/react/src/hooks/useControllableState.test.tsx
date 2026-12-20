import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useControllableState } from './useControllableState.js';

describe('useControllableState', () => {
  it('keeps its own value when uncontrolled and reports each change', () => {
    const onChange = vi.fn();
    const { result } = renderHook(() =>
      useControllableState<string>({ value: undefined, defaultValue: 'a', onChange }),
    );
    expect(result.current[0]).toBe('a');
    act(() => result.current[1]('b'));
    expect(result.current[0]).toBe('b');
    expect(onChange).toHaveBeenCalledExactlyOnceWith('b');
  });

  it('shows the parent value when controlled and only reports a change', () => {
    const onChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ value }) => useControllableState<string>({ value, defaultValue: 'a', onChange }),
      { initialProps: { value: 'x' } },
    );
    expect(result.current[0]).toBe('x');
    act(() => result.current[1]('b'));
    expect(result.current[0]).toBe('x');
    expect(onChange).toHaveBeenCalledExactlyOnceWith('b');
    rerender({ value: 'y' });
    expect(result.current[0]).toBe('y');
  });

  it('calls a function default once, on the first render', () => {
    const makeDefault = vi.fn(() => 'lazy');
    const { result, rerender } = renderHook(() =>
      useControllableState<string>({ value: undefined, defaultValue: makeDefault }),
    );
    rerender();
    expect(result.current[0]).toBe('lazy');
    expect(makeDefault).toHaveBeenCalledTimes(1);
  });
});
