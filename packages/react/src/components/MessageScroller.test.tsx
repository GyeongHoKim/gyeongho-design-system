import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MessageScroller, type MessageScrollerProps } from './MessageScroller.js';

/** Gives the viewport the scroll size that jsdom can't compute. */
function setScrollBox(el: HTMLElement, box: { scrollHeight: number; clientHeight: number }): void {
  Object.defineProperty(el, 'scrollHeight', { configurable: true, value: box.scrollHeight });
  Object.defineProperty(el, 'clientHeight', { configurable: true, value: box.clientHeight });
}

function Log({ count, ...props }: MessageScrollerProps & { count: number }) {
  return (
    <MessageScroller role="log" aria-label="conversation" {...props}>
      {Array.from({ length: count }, (_, i) => `message ${i + 1}`).map((text) => (
        <p key={text}>{text}</p>
      ))}
    </MessageScroller>
  );
}

describe('MessageScroller', () => {
  it('renders its messages', () => {
    render(
      <MessageScroller style={{ maxHeight: 200 }}>
        <p>first</p>
        <p>second</p>
      </MessageScroller>,
    );
    expect(screen.getByText('first')).toBeInTheDocument();
    expect(screen.getByText('second')).toBeInTheDocument();
  });

  it('is a themed, scrollable viewport', () => {
    const { container } = render(<MessageScroller>content</MessageScroller>);
    const viewport = container.firstElementChild as HTMLElement;
    expect(viewport).toHaveStyle({ overflowY: 'auto', scrollbarWidth: 'thin' });
  });

  it('makes the viewport keyboard-focusable so keyboard users can scroll it (GHD-106)', () => {
    const { container } = render(<MessageScroller>content</MessageScroller>);
    expect(container.firstElementChild).toHaveAttribute('tabindex', '0');
  });

  it('forwards arbitrary props such as role to the viewport', () => {
    render(
      <MessageScroller role="log" aria-label="conversation">
        x
      </MessageScroller>,
    );
    expect(screen.getByRole('log', { name: 'conversation' })).toBeInTheDocument();
  });

  describe('following the newest message', () => {
    it('keeps the newest message in view while the reader is at the bottom', () => {
      const { rerender } = render(<Log count={2} />);
      const log = screen.getByRole('log');
      setScrollBox(log, { scrollHeight: 1000, clientHeight: 200 });
      rerender(<Log count={3} />);
      expect(log.scrollTop).toBe(1000);
    });

    it('stops following once the reader scrolls up', () => {
      const { rerender } = render(<Log count={2} />);
      const log = screen.getByRole('log');
      setScrollBox(log, { scrollHeight: 1000, clientHeight: 200 });
      log.scrollTop = 100;
      fireEvent.scroll(log);
      rerender(<Log count={3} />);
      expect(log.scrollTop).toBe(100);
    });

    it('does not follow when stickToBottom is false', () => {
      const { rerender } = render(<Log count={2} stickToBottom={false} />);
      const log = screen.getByRole('log');
      setScrollBox(log, { scrollHeight: 1000, clientHeight: 200 });
      rerender(<Log count={3} stickToBottom={false} />);
      expect(log.scrollTop).toBe(0);
    });

    it("tracks the scroll position and still calls the consumer's onScroll", () => {
      const onScroll = vi.fn();
      const { rerender } = render(<Log count={2} onScroll={onScroll} />);
      const log = screen.getByRole('log');
      setScrollBox(log, { scrollHeight: 1000, clientHeight: 200 });
      log.scrollTop = 100;
      fireEvent.scroll(log);
      expect(onScroll).toHaveBeenCalledTimes(1);
      rerender(<Log count={3} onScroll={onScroll} />);
      expect(log.scrollTop).toBe(100);
    });
  });
});
