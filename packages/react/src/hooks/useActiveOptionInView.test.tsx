import { render } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { scrollToOption } from '../lib/scrollToOption.js';
import { useActiveOptionInView } from './useActiveOptionInView.js';

vi.mock('../lib/scrollToOption.js', () => ({ scrollToOption: vi.fn() }));

/** jsdom has no layout, so the test sets the height of the list and reports the change itself. */
let height = 0;
let reportResize = () => {};

function List({ open, optionId }: { open: boolean; optionId: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useActiveOptionInView(ref, open, optionId);
  return (
    <div
      ref={(element) => {
        ref.current = element;
        if (element) {
          Object.defineProperty(element, 'clientHeight', { configurable: true, get: () => height });
        }
      }}
    />
  );
}

function resizeTo(next: number): void {
  height = next;
  reportResize();
}

describe('useActiveOptionInView (GHD-131)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.mocked(scrollToOption).mockClear();
  });

  it('scrolls when the open list gets its height and when it gets shorter, to the latest option', () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          reportResize = callback;
        }
        observe() {}
        disconnect() {
          reportResize = () => {};
        }
      },
    );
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
  });
});
