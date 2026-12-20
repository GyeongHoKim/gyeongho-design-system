import { act, renderHook } from '@testing-library/react';
import type { LayoutChangeEvent } from 'react-native';
import { describe, expect, it } from 'vitest';
import { type UseSketchParams, useMeasuredSeed, useSketch } from './useSketch.js';

const PARAMS: UseSketchParams = { inset: 2, roughness: 1.4, bowing: 2, radius: 8 };

function layout(width: number, height: number): LayoutChangeEvent {
  return { nativeEvent: { layout: { x: 0, y: 0, width, height } } } as LayoutChangeEvent;
}

describe('useSketch', () => {
  it('skips geometry while disabled but keeps measuring, then draws once enabled', () => {
    const { result, rerender } = renderHook((params: UseSketchParams) => useSketch(params), {
      initialProps: { ...PARAMS, enabled: false } as UseSketchParams,
    });
    act(() => result.current.onLayout(layout(200, 48)));
    expect(result.current.size).toEqual({ width: 200, height: 48 });
    expect(result.current.drawable).toBeNull();

    rerender(PARAMS);
    expect(result.current.drawable?.strokePaths.length).toBeGreaterThan(0);
  });
});

describe('useMeasuredSeed', () => {
  it('reports the measured size and keeps one seed across renders', () => {
    const { result, rerender } = renderHook(() => useMeasuredSeed());
    const { seed } = result.current;
    expect(result.current.size).toEqual({ width: 0, height: 0 });

    act(() => result.current.onLayout(layout(200, 48)));
    rerender();
    expect(result.current.size).toEqual({ width: 200, height: 48 });
    expect(result.current.seed).toBe(seed);
  });

  // Geometry is memoised on `size`, so a repeated layout must not hand out a
  // new object and rebuild it.
  it('keeps the same size object when a layout repeats the size', () => {
    const { result } = renderHook(() => useMeasuredSeed());
    act(() => result.current.onLayout(layout(200, 48)));
    const size = result.current.size;
    act(() => result.current.onLayout(layout(200, 48)));
    expect(result.current.size).toBe(size);
  });
});
