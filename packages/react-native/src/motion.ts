import { type DependencyList, useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';

/**
 * Start an `Animated` loop unless the OS "reduce motion" setting is on, and
 * stop it on cleanup. Spinner, Progress and Skeleton use it.
 *
 * @param createLoop  Builds the loop once the setting is known to be off.
 * @param deps        The loop is rebuilt when these change.
 * @param enabled     When `false`, no loop runs (a determinate Progress, say).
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
    AccessibilityInfo.isReduceMotionEnabled().then(
      (reduce) => {
        if (cancelled || reduce) {
          return;
        }
        loop = createLoop();
        loop.start();
      },
      () => {
        // The setting could not be read (see `startReduceMotionWatch`), so
        // the loop stays off.
      },
    );
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [...deps, enabled]);
}

/**
 * Animate `value` to `toValue` with `Animated.timing`, or set it there in one
 * step when the OS "reduce motion" setting is on. Returns a cancel function
 * for an effect's cleanup: it drops the move if the setting has not been read
 * yet, so a stale target cannot land after a newer one.
 *
 * If the setting cannot be read, the value is set to `toValue` at once. The
 * caller is usually revealing content, and waiting for an answer that never
 * comes would leave it hidden.
 */
export function animateUnlessReducedMotion(
  value: Animated.Value,
  toValue: number,
  config: Omit<Animated.TimingAnimationConfig, 'toValue'>,
): () => void {
  let cancelled = false;
  AccessibilityInfo.isReduceMotionEnabled().then(
    (reduce) => {
      if (cancelled) {
        return;
      }
      if (reduce) {
        value.setValue(toValue);
        return;
      }
      Animated.timing(value, { ...config, toValue }).start();
    },
    () => {
      if (!cancelled) {
        value.setValue(toValue);
      }
    },
  );
  return () => {
    cancelled = true;
  };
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
