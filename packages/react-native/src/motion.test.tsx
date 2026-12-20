import { act, render } from '@testing-library/react';
import { AccessibilityInfo, type Animated } from 'react-native';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useReducedMotionLoop } from './motion.js';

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
