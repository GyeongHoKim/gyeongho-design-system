import { act, renderHook } from '@testing-library/react';
import type { LayoutChangeEvent } from 'react-native';
import { describe, expect, it } from 'vitest';
import { type UseSketchParams, useSketch } from './useSketch.js';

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
