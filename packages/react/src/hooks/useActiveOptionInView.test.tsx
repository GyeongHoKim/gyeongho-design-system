import { render, waitFor } from '@testing-library/react';
import { type ReactNode, useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { scrollToOption } from '../lib/scrollToOption.js';
import { useActiveOptionInView } from './useActiveOptionInView.js';

vi.mock('../lib/scrollToOption.js', () => ({ scrollToOption: vi.fn(() => true) }));

/** jsdom has no layout, so the test sets the height of the list and reports the change itself. */
let height = 0;
let width = 200;
let reportResize = () => {};

function List({
  open,
  optionId,
  children,
}: {
  open: boolean;
  optionId?: string;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useActiveOptionInView(ref, open, optionId);
  return (
    <div
      ref={(element) => {
        ref.current = element;
        if (element) {
          Object.defineProperties(element, {
            clientHeight: { configurable: true, get: () => height },
            clientWidth: { configurable: true, get: () => width },
          });
        }
      }}
    >
      {children}
    </div>
  );
}

function resizeTo(next: number): void {
  height = next;
  reportResize();
}

/** A `ResizeObserver` that reports only when the test calls `resizeTo`. */
class ManualResizeObserver {
  constructor(callback: () => void) {
    reportResize = callback;
  }
  observe() {}
  disconnect() {
    reportResize = () => {};
  }
}

describe('useActiveOptionInView (GHD-131)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.mocked(scrollToOption).mockClear();
  });

  it('scrolls when the open list gets its height and when it gets shorter, to the latest option', () => {
    vi.stubGlobal('ResizeObserver', ManualResizeObserver);
    const { rerender } = render(<List open={false} optionId="a" />);
    resizeTo(500);
    expect(scrollToOption).not.toHaveBeenCalled();

    rerender(<List open optionId="a" />);
    resizeTo(500);
    expect(scrollToOption).toHaveBeenLastCalledWith(expect.any(HTMLElement), 'a');

    rerender(<List open optionId="b" />);
    resizeTo(600);
    expect(scrollToOption).toHaveBeenCalledTimes(1);

    resizeTo(300);
    expect(scrollToOption).toHaveBeenCalledTimes(2);
    expect(scrollToOption).toHaveBeenLastCalledWith(expect.any(HTMLElement), 'b');

    // Narrower rows can wrap, and move the option without a change of the height.
    width = 100;
    resizeTo(300);
    expect(scrollToOption).toHaveBeenCalledTimes(3);
  });

  it('tries again as the list grows until the option is there, then stops', () => {
    vi.stubGlobal('ResizeObserver', ManualResizeObserver);
    vi.mocked(scrollToOption).mockReturnValueOnce(false);
    render(<List open optionId="a" />);
    resizeTo(100);
    resizeTo(500);
    expect(scrollToOption).toHaveBeenCalledTimes(2);
    resizeTo(600);
    expect(scrollToOption).toHaveBeenCalledTimes(2);
  });

  it('scrolls when the content of the list changes, but not when only the option does', async () => {
    vi.stubGlobal('ResizeObserver', ManualResizeObserver);
    const { rerender } = render(
      <List open optionId="a">
        one
      </List>,
    );
    resizeTo(500);
    expect(scrollToOption).toHaveBeenCalledTimes(1);

    rerender(
      <List open optionId="b">
        one
      </List>,
    );
    await new Promise((resolve) => setTimeout(resolve));
    expect(scrollToOption).toHaveBeenCalledTimes(1);

    rerender(
      <List open optionId="c">
        two
      </List>,
    );
    await waitFor(() => expect(scrollToOption).toHaveBeenCalledTimes(2));
    expect(scrollToOption).toHaveBeenLastCalledWith(expect.any(HTMLElement), 'c');

    rerender(
      <List open={false} optionId="c">
        three
      </List>,
    );
    await new Promise((resolve) => setTimeout(resolve));
    expect(scrollToOption).toHaveBeenCalledTimes(2);
  });

  it('scrolls when options with the same text change places and React reuses their elements', async () => {
    vi.stubGlobal('ResizeObserver', ManualResizeObserver);
    const list = (first: string, second: string, color: string) => (
      <List open optionId="a">
        <div id={first} style={{ color }}>
          Same
        </div>
        <div id={second}>Same</div>
      </List>
    );
    const { rerender } = render(list('a', 'b', 'red'));
    resizeTo(500);
    expect(scrollToOption).toHaveBeenCalledTimes(1);

    // The look of an option changes with the highlight, which the pointer also moves.
    rerender(list('a', 'b', 'blue'));
    await new Promise((resolve) => setTimeout(resolve));
    expect(scrollToOption).toHaveBeenCalledTimes(1);

    rerender(list('b', 'a', 'blue'));
    await waitFor(() => expect(scrollToOption).toHaveBeenCalledTimes(2));
  });

  it('starts from the top each time the list opens, even without an option to show', () => {
    vi.stubGlobal('ResizeObserver', ManualResizeObserver);
    const { container, rerender } = render(<List open />);
    const list = container.firstElementChild as HTMLElement;
    list.scrollTop = 400;
    resizeTo(500);
    expect(list.scrollTop).toBe(0);

    list.scrollTop = 400;
    resizeTo(300);
    expect(list.scrollTop).toBe(400);

    rerender(<List open={false} />);
    rerender(<List open />);
    resizeTo(300);
    expect(list.scrollTop).toBe(0);
  });
});
