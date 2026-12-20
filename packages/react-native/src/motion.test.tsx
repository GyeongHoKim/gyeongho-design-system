import { act, render } from '@testing-library/react';
import { AccessibilityInfo, Animated } from 'react-native';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { animateUnlessReducedMotion, useReducedMotionLoop } from './motion.js';

function fakeLoop() {
  return { start: vi.fn(), stop: vi.fn(), reset: vi.fn() };
}

type FakeLoop = ReturnType<typeof fakeLoop>;

function Probe({
  createLoop,
  enabled,
}: {
  createLoop: () => Animated.CompositeAnimation;
  enabled?: boolean;
}) {
  useReducedMotionLoop(createLoop, [], enabled);
  return null;
}

/** Render the probe with a loop factory that records the loops it builds. */
function renderProbe(enabled?: boolean) {
  const loops: FakeLoop[] = [];
  const createLoop = vi.fn(() => {
    const loop = fakeLoop();
    loops.push(loop);
    return loop as unknown as Animated.CompositeAnimation;
  });
  const view = render(<Probe createLoop={createLoop} enabled={enabled} />);
  const setEnabled = (next: boolean) =>
    view.rerender(<Probe createLoop={createLoop} enabled={next} />);
  return { createLoop, loops, unmount: view.unmount, setEnabled };
}

/** Let the pending reduce-motion query resolve. */
async function settle() {
  await act(async () => {});
}

describe('useReducedMotionLoop', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('starts the loop when reduce motion is off', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const { createLoop, loops } = renderProbe();
    await settle();
    expect(createLoop).toHaveBeenCalledTimes(1);
    expect(loops[0]?.start).toHaveBeenCalledTimes(1);
  });

  it('builds no loop when reduce motion is on', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const { createLoop } = renderProbe();
    await settle();
    expect(createLoop).not.toHaveBeenCalled();
  });

  it('stops the running loop on unmount', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const { loops, unmount } = renderProbe();
    await settle();
    unmount();
    expect(loops[0]?.stop).toHaveBeenCalledTimes(1);
  });

  it('never starts a loop whose query answers after unmount', async () => {
    let answer: (reduce: boolean) => void = () => {};
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    const { createLoop, unmount } = renderProbe();
    unmount();
    answer(false);
    await settle();
    expect(createLoop).not.toHaveBeenCalled();
  });

  // React Native rejects the query when its native accessibility module is
  // unavailable. A rejection nobody handles fails the test run.
  it('builds no loop when the reduce-motion query fails', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockRejectedValue(null);
    const { createLoop } = renderProbe();
    await settle();
    expect(createLoop).not.toHaveBeenCalled();
  });

  it('makes no query and builds no loop while disabled', async () => {
    const query = vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const { createLoop } = renderProbe(false);
    await settle();
    expect(query).not.toHaveBeenCalled();
    expect(createLoop).not.toHaveBeenCalled();
  });

  it('stops the loop when it is disabled', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const { loops, setEnabled } = renderProbe(true);
    await settle();
    setEnabled(false);
    expect(loops[0]?.stop).toHaveBeenCalledTimes(1);
  });
});

describe('animateUnlessReducedMotion', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** A value at 0 that records every value it is set to. */
  function trackedValue() {
    const value = new Animated.Value(0);
    const seen: number[] = [];
    value.addListener(({ value: next }) => seen.push(next));
    return { value, seen };
  }

  it('animates to the target when reduce motion is off', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const timing = vi.spyOn(Animated, 'timing');
    const { value, seen } = trackedValue();
    animateUnlessReducedMotion(value, 1, { duration: 200, useNativeDriver: false });
    await settle();
    expect(timing).toHaveBeenCalledExactlyOnceWith(value, {
      toValue: 1,
      duration: 200,
      useNativeDriver: false,
    });
    await vi.waitFor(() => expect(seen.at(-1)).toBe(1));
  });

  it('jumps to the target when reduce motion is on', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const timing = vi.spyOn(Animated, 'timing');
    const { value, seen } = trackedValue();
    animateUnlessReducedMotion(value, 1, { duration: 200, useNativeDriver: false });
    await settle();
    expect(timing).not.toHaveBeenCalled();
    expect(seen).toEqual([1]);
  });

  it('jumps to the target when the reduce-motion query fails', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockRejectedValue(null);
    const timing = vi.spyOn(Animated, 'timing');
    const { value, seen } = trackedValue();
    animateUnlessReducedMotion(value, 1, { duration: 200, useNativeDriver: false });
    await settle();
    expect(timing).not.toHaveBeenCalled();
    expect(seen).toEqual([1]);
  });

  it.each([
    ['answers', () => Promise.resolve(true)],
    ['fails', () => Promise.reject(null)],
  ])('leaves the value alone when cancelled before the query %s', async (_, answer) => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockImplementation(answer);
    const { value, seen } = trackedValue();
    const cancel = animateUnlessReducedMotion(value, 1, { duration: 200, useNativeDriver: false });
    cancel();
    await settle();
    expect(seen).toEqual([]);
  });
});
