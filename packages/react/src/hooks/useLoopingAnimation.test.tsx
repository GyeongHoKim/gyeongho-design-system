import { act, render } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubMatchMedia } from '../test/matchMedia.js';
import { type LoopingAnimationOptions, useLoopingAnimation } from './useLoopingAnimation.js';

const KEYFRAMES: Keyframe[] = [{ opacity: 0 }, { opacity: 1 }];

function Looping(props: LoopingAnimationOptions) {
  const ref = useRef<HTMLDivElement>(null);
  useLoopingAnimation(ref, KEYFRAMES, props);
  return <div ref={ref} />;
}

describe('useLoopingAnimation', () => {
  // jsdom has no Web Animations API, so without this stub the hook bails out before animating.
  const original = Object.getOwnPropertyDescriptor(Element.prototype, 'animate');
  const cancel = vi.fn();
  const animate = vi.fn(() => ({ cancel }));

  // Cleared before each test: RTL unmounts the previous test's tree after this
  // file's afterEach, and that unmount calls cancel.
  beforeEach(() => {
    animate.mockClear();
    cancel.mockClear();
    Object.defineProperty(Element.prototype, 'animate', {
      configurable: true,
      writable: true,
      value: animate,
    });
  });

  afterEach(() => {
    if (original) {
      Object.defineProperty(Element.prototype, 'animate', original);
    } else {
      Reflect.deleteProperty(Element.prototype, 'animate');
    }
    vi.unstubAllGlobals();
  });

  it('loops forever with the given duration and easing', () => {
    render(<Looping durationMs={800} easing="ease-in-out" />);
    expect(animate).toHaveBeenCalledOnce();
    expect(animate).toHaveBeenCalledWith(KEYFRAMES, {
      duration: 800,
      easing: 'ease-in-out',
      iterations: Number.POSITIVE_INFINITY,
    });
  });

  it('defaults to linear easing', () => {
    render(<Looping durationMs={800} />);
    expect(animate).toHaveBeenCalledWith(KEYFRAMES, expect.objectContaining({ easing: 'linear' }));
  });

  it('does not animate when the user asks for reduced motion', () => {
    stubMatchMedia(true);
    render(<Looping durationMs={800} />);
    expect(animate).not.toHaveBeenCalled();
  });

  it('stops while the user asks for reduced motion and starts again after', () => {
    const media = stubMatchMedia(false);
    render(<Looping durationMs={800} />);
    expect(animate).toHaveBeenCalledOnce();
    act(() => media.set(true));
    expect(cancel).toHaveBeenCalledOnce();
    act(() => media.set(false));
    expect(animate).toHaveBeenCalledTimes(2);
  });

  it('does not restart when it re-renders with the same keyframes', () => {
    const { rerender } = render(<Looping durationMs={800} />);
    rerender(<Looping durationMs={800} />);
    expect(animate).toHaveBeenCalledOnce();
    expect(cancel).not.toHaveBeenCalled();
  });

  it('does not animate while disabled', () => {
    render(<Looping durationMs={800} enabled={false} />);
    expect(animate).not.toHaveBeenCalled();
  });

  it('cancels the animation on unmount', () => {
    const { unmount } = render(<Looping durationMs={800} />);
    expect(cancel).not.toHaveBeenCalled();
    unmount();
    expect(cancel).toHaveBeenCalledOnce();
  });

  it('cancels the animation when it is disabled', () => {
    const { rerender } = render(<Looping durationMs={800} />);
    rerender(<Looping durationMs={800} enabled={false} />);
    expect(cancel).toHaveBeenCalledOnce();
    expect(animate).toHaveBeenCalledOnce();
  });
});
