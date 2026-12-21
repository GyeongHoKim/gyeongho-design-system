import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDelayedOpen } from './useDelayedOpen.js';

describe('useDelayedOpen', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  it('opens after the delay, not before', () => {
    const { result } = renderHook(() => useDelayedOpen());
    act(() => result.current.openAfter(100));
    advance(99);
    expect(result.current.open).toBe(false);
    advance(1);
    expect(result.current.open).toBe(true);
  });

  it('keeps only the latest request', () => {
    const { result } = renderHook(() => useDelayedOpen(true));
    act(() => result.current.closeAfter(100));
    act(() => result.current.openAfter(50));
    advance(200);
    expect(result.current.open).toBe(true);
  });

  it('drops a pending change on cancel', () => {
    const { result } = renderHook(() => useDelayedOpen(true));
    act(() => result.current.closeAfter(100));
    act(() => result.current.cancel());
    advance(200);
    expect(result.current.open).toBe(true);
  });

  it('applies setOpenNow at once and cancels a pending change', () => {
    const { result } = renderHook(() => useDelayedOpen());
    act(() => result.current.openAfter(100));
    act(() => result.current.setOpenNow(false));
    advance(200);
    expect(result.current.open).toBe(false);
    act(() => result.current.setOpenNow(true));
    expect(result.current.open).toBe(true);
  });

  it('clears a pending timer on unmount', () => {
    const { result, unmount } = renderHook(() => useDelayedOpen());
    act(() => result.current.openAfter(100));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
