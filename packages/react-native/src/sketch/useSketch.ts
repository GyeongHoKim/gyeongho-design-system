import type { SketchDrawable } from '@ghds/sketch-core';
import { useCallback, useMemo, useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import {
  buildOutline,
  makeSeed,
  type Size,
  type SketchParams,
  type SketchShape,
} from './options.js';

/** Inputs to {@link useSketch}: token-derived sketch params + the stroke inset. */
export interface UseSketchParams extends Omit<SketchParams, 'seed'> {
  /** Primitive to draw. Defaults to `'rectangle'`. */
  shape?: SketchShape;
  /** Inset (px) so the stroke is not clipped, usually the border width token. */
  inset: number;
  /**
   * Whether to generate geometry. Defaults to `true`. When `false` the host
   * is still measured (so turning it back on draws immediately) but `drawable`
   * stays `null`, for components that only render a sketch in some states.
   */
  enabled?: boolean;
}

/** Output of {@link useMeasuredSeed}: wire `onLayout` to the host element. */
export interface MeasuredSeed {
  /** Pass to the host element's `onLayout` so the hook can measure it. */
  onLayout: (event: LayoutChangeEvent) => void;
  /** Most recent measured size (`{ 0, 0 }` before first layout). */
  size: Size;
  /** The instance-stable PRNG seed. */
  seed: number;
}

/**
 * The measuring half of {@link useSketch}, for components that draw their own
 * shapes (lines, several pieces) instead of one outline.
 *
 * The seed is fixed once per instance so hover/focus re-renders do not make
 * the sketch shimmer. A layout event that repeats the current size keeps the
 * same `size` object, so geometry memoised on it is not rebuilt.
 */
export function useMeasuredSeed(): MeasuredSeed {
  const seedRef = useRef<number | null>(null);
  if (seedRef.current === null) {
    seedRef.current = makeSeed();
  }
  const seed = seedRef.current;

  const [size, setSize] = useState<Size>({ width: 0, height: 0 });

  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
  }, []);

  return { onLayout, size, seed };
}

/** Output of {@link useSketch}: wire `onLayout` to the host element. */
export interface UseSketchResult {
  /** Pass to the host element's `onLayout` so the hook can measure it. */
  onLayout: (event: LayoutChangeEvent) => void;
  /** Most recent measured size (`{ 0, 0 }` before first layout). */
  size: Size;
  /** Sketchy outline IR for the current size, or `null` before measurement. */
  drawable: SketchDrawable | null;
  /** The instance-stable PRNG seed, for extra shapes drawn alongside the outline. */
  seed: number;
}

/**
 * React adapter for `@ghds/sketch-core`. It measures with `onLayout` where the
 * web adapter uses `ResizeObserver`, and `SketchBackground` draws the result
 * with `react-native-svg`. The call into the geometry core matches the web
 * adapter. The outline is rebuilt only when the measured size or a sketch
 * parameter changes.
 */
export function useSketch(params: UseSketchParams): UseSketchResult {
  const {
    shape = 'rectangle',
    inset,
    roughness,
    bowing,
    fillStyle,
    hachureGap,
    hachureAngle,
    elevation,
    radius,
    enabled = true,
  } = params;

  const { onLayout, size, seed } = useMeasuredSeed();

  const drawable = useMemo(
    () =>
      enabled
        ? buildOutline(shape, size, inset, {
            seed,
            roughness,
            bowing,
            fillStyle,
            hachureGap,
            hachureAngle,
            elevation,
            radius,
          })
        : null,
    [
      enabled,
      shape,
      size,
      inset,
      seed,
      roughness,
      bowing,
      fillStyle,
      hachureGap,
      hachureAngle,
      elevation,
      radius,
    ],
  );

  return { onLayout, size, drawable, seed };
}
