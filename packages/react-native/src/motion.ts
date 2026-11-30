import { type DependencyList, useEffect, useRef } from 'react';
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

/*
 * One shared watch on the OS "reduce motion" setting for every component that
 * needs it synchronously. It is shared, not per component, because
 * react-native-web keys `reduceMotionChanged` listeners by the handler's source
 * text: per-instance handlers would collide, and removing one would remove
 * another's. The watch starts with the first subscriber and stops with the last.
 */

/** The latest known setting, or `undefined` while it is not known. */
let reduceMotionSetting: boolean | undefined;
const reduceMotionSubscribers = new Set<(reduce: boolean) => void>();
let stopReduceMotionWatch: (() => void) | undefined;

function publishReduceMotion(reduce: boolean): void {
  reduceMotionSetting = reduce;
  for (const subscriber of reduceMotionSubscribers) {
    subscriber(reduce);
  }
}

function startReduceMotionWatch(): () => void {
  let active = true;
  // A change event is newer than the initial query; don't let a late query
  // result overwrite it.
  let changed = false;
  AccessibilityInfo.isReduceMotionEnabled().then(
    (reduce) => {
      if (active && !changed) {
        publishReduceMotion(reduce);
      }
    },
    () => {
      // React Native rejects when its native accessibility module is
      // unavailable. Keep the setting unknown, so motion stays off.
    },
  );
  const onChange = (reduce: boolean) => {
    changed = true;
    publishReduceMotion(reduce);
  };
  // react-native-web returns nothing when `matchMedia` is unavailable.
  const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', onChange) as
    | ReturnType<typeof AccessibilityInfo.addEventListener>
    | undefined;
  return () => {
    active = false;
    subscription?.remove();
    reduceMotionSetting = undefined;
  };
}

function subscribeReduceMotion(subscriber: (reduce: boolean) => void): () => void {
  reduceMotionSubscribers.add(subscriber);
  if (!stopReduceMotionWatch) {
    stopReduceMotionWatch = startReduceMotionWatch();
  }
  return () => {
    reduceMotionSubscribers.delete(subscriber);
    if (reduceMotionSubscribers.size === 0 && stopReduceMotionWatch) {
      stopReduceMotionWatch();
      stopReduceMotionWatch = undefined;
    }
  };
}

/**
 * A ref that always holds the current OS "reduce motion" setting. Read
 * `.current` where motion is started synchronously from an event handler: the
 * handler need not await `AccessibilityInfo.isReduceMotionEnabled()`, which
 * would open a window for later events to race it, and a change is visible at
 * once, before React re-renders.
 *
 * Holds `true` while the setting is not known yet (before the first query
 * resolves, or if it fails): skipping the animation is the safe default.
 */
export function useReducedMotionRef(): { readonly current: boolean } {
  const ref = useRef(reduceMotionSetting ?? true);
  useEffect(() => {
    const unsubscribe = subscribeReduceMotion((reduce) => {
      ref.current = reduce;
    });
    ref.current = reduceMotionSetting ?? true;
    return unsubscribe;
  }, []);
  return ref;
}
