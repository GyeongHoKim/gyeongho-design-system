import { type DependencyList, useEffect, useState } from 'react';
import { AccessibilityInfo, type Animated } from 'react-native';

/**
 * Start an `Animated` loop unless the OS "reduce motion" setting is on, and
 * stop it on cleanup. Shared by Spinner, Progress, and Skeleton so the
 * reduce-motion guard and loop lifecycle live in one place rather than being
 * copy-pasted per component.
 *
 * @param createLoop  Lazily builds the loop (closes over the caller's `Animated.Value`s).
 * @param deps        Effect dependencies — re-create the loop when these change.
 * @param enabled     When `false`, no loop runs (e.g. a determinate Progress).
 */
export function useReducedMotionLoop(
  createLoop: () => Animated.CompositeAnimation,
  deps: DependencyList,
  enabled = true,
): void {
  // biome-ignore lint/correctness/useExhaustiveDependencies: `createLoop` closes over the caller's animated values; re-runs are governed by `deps`.
  useEffect(() => {
    if (!enabled) {
      return;
    }
    let cancelled = false;
    let loop: Animated.CompositeAnimation | undefined;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled || reduce) {
        return;
      }
      loop = createLoop();
      loop.start();
    });
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [...deps, enabled]);
}

/**
 * The OS "reduce motion" setting, read once on mount and kept current through
 * `reduceMotionChanged`. Use it where motion is started synchronously from an
 * event handler, so the handler does not have to await
 * `AccessibilityInfo.isReduceMotionEnabled()` and open a window in which later
 * events can race it.
 *
 * Returns `true` until the first query resolves: when the preference is not
 * known yet, skipping the animation is the safe default.
 */
export function useReducedMotion(): boolean {
  const [reduce, setReduce] = useState(true);
  useEffect(() => {
    let cancelled = false;
    // A change event is newer than the initial query; don't let a late query
    // result overwrite it.
    let changed = false;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (!cancelled && !changed) {
        setReduce(value);
      }
    });
    const onChange = (value: boolean) => {
      changed = true;
      setReduce(value);
    };
    // react-native-web returns nothing when `matchMedia` is unavailable.
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', onChange) as
      | ReturnType<typeof AccessibilityInfo.addEventListener>
      | undefined;
    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, []);
  return reduce;
}
