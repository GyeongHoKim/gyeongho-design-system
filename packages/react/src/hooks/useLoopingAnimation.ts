import { type RefObject, useEffect } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion.js';

/** Options for {@link useLoopingAnimation}. */
export interface LoopingAnimationOptions {
  /** Duration of one iteration, in milliseconds. */
  durationMs: number;
  /** CSS timing function. Defaults to `'linear'`. */
  easing?: string;
  /** When `false`, the animation does not run (e.g. a determinate Progress). */
  enabled?: boolean;
}

/**
 * Runs `keyframes` on `ref` forever with the Web Animations API, and stops while
 * the user asks for reduced motion. Pass keyframes defined at module scope: a new
 * array on each render restarts the animation.
 */
export function useLoopingAnimation(
  ref: RefObject<Element | null>,
  keyframes: Keyframe[],
  options: LoopingAnimationOptions,
): void {
  const { durationMs, easing = 'linear', enabled = true } = options;
  const reducedMotion = usePrefersReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!enabled || reducedMotion || !el || typeof el.animate !== 'function') {
      return;
    }
    const animation = el.animate(keyframes, {
      duration: durationMs,
      easing,
      iterations: Number.POSITIVE_INFINITY,
    });
    return () => animation.cancel();
  }, [ref, keyframes, durationMs, easing, enabled, reducedMotion]);
}
