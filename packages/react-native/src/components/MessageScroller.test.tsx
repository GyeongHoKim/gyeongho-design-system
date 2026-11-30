import { act, screen } from '@testing-library/react';
import { forwardRef, type ReactNode, useImperativeHandle } from 'react';
import { AccessibilityInfo } from 'react-native';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithTheme } from '../test-utils.js';
import { Text } from '../theme/primitives.js';
import { MessageScroller } from './MessageScroller.js';

/**
 * jsdom has no layout, so react-native-web's ScrollView never fires
 * `onContentSizeChange`. Swap in a ScrollView double that records its latest
 * props and exposes a spied `scrollToEnd` through the ref, so tests can drive
 * content-size changes and scroll events and observe how the component scrolls.
 */
interface ScrollEventDouble {
  nativeEvent: {
    contentOffset: { x: number; y: number };
    contentSize: { width: number; height: number };
    layoutMeasurement: { width: number; height: number };
  };
}

const scrollView = vi.hoisted(() => ({
  scrollToEnd: vi.fn(),
  onContentSizeChange: undefined as ((width: number, height: number) => void) | undefined,
  onScroll: undefined as ((event: ScrollEventDouble) => void) | undefined,
}));

vi.mock('react-native', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-native')>();
  interface ScrollViewDoubleProps {
    testID?: string;
    children?: ReactNode;
    onContentSizeChange?: (width: number, height: number) => void;
    onScroll?: (event: ScrollEventDouble) => void;
  }
  const ScrollView = forwardRef<
    { scrollToEnd: typeof scrollView.scrollToEnd },
    ScrollViewDoubleProps
  >(function ScrollViewDouble({ testID, children, onContentSizeChange, onScroll }, ref) {
    scrollView.onContentSizeChange = onContentSizeChange;
    scrollView.onScroll = onScroll;
    useImperativeHandle(ref, () => ({ scrollToEnd: scrollView.scrollToEnd }));
    return <actual.View testID={testID}>{children}</actual.View>;
  });
  return { ...actual, ScrollView };
});

function growContent() {
  act(() => {
    scrollView.onContentSizeChange?.(320, 1000);
  });
}

/** Scroll the 280px-tall viewport over 1000px of content to `offsetY`. */
function scrollTo(offsetY: number) {
  act(() => {
    scrollView.onScroll?.({
      nativeEvent: {
        contentOffset: { x: 0, y: offsetY },
        contentSize: { width: 320, height: 1000 },
        layoutMeasurement: { width: 320, height: 280 },
      },
    });
  });
}

describe('MessageScroller', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    scrollView.scrollToEnd.mockReset();
    scrollView.onContentSizeChange = undefined;
    scrollView.onScroll = undefined;
  });

  it('renders its children', () => {
    renderWithTheme(
      <MessageScroller testID="log">
        <Text>First message</Text>
        <Text>Second message</Text>
      </MessageScroller>,
    );
    expect(screen.getByTestId('log')).toBeInTheDocument();
    expect(screen.getByText('First message')).toBeInTheDocument();
    expect(screen.getByText('Second message')).toBeInTheDocument();
  });

  it('renders with stickToBottom disabled without error', () => {
    renderWithTheme(
      <MessageScroller stickToBottom={false} testID="log">
        <Text>Only message</Text>
      </MessageScroller>,
    );
    expect(screen.getByTestId('log')).toBeInTheDocument();
    expect(screen.getByText('Only message')).toBeInTheDocument();
  });

  describe('auto-scroll', () => {
    /** Mounts a scroller and lets the initial reduce-motion query settle. */
    async function mountScroller(props: { stickToBottom?: boolean } = {}) {
      const view = renderWithTheme(
        <MessageScroller testID="log" {...props}>
          <Text>Message</Text>
        </MessageScroller>,
      );
      await act(async () => {});
      return view;
    }

    it('jumps to the end without animating when reduce motion is on', async () => {
      vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
      await mountScroller();
      growContent();
      expect(scrollView.scrollToEnd).toHaveBeenCalledExactlyOnceWith({ animated: false });
    });

    it('animates the scroll to the end when reduce motion is off', async () => {
      vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
      await mountScroller();
      growContent();
      expect(scrollView.scrollToEnd).toHaveBeenCalledExactlyOnceWith({ animated: true });
    });

    it('jumps without animating while the reduce-motion setting is still unknown', () => {
      vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockReturnValue(
        new Promise<boolean>(() => {}),
      );
      renderWithTheme(
        <MessageScroller testID="log">
          <Text>Message</Text>
        </MessageScroller>,
      );
      growContent();
      expect(scrollView.scrollToEnd).toHaveBeenCalledExactlyOnceWith({ animated: false });
    });

    it('follows reduce-motion changes made while mounted', async () => {
      vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
      let onReduceMotionChanged: (reduce: boolean) => void = () => {};
      // `addEventListener` is overloaded per event; type the double as the
      // reduceMotionChanged overload the hook subscribes to.
      const addReduceMotionListener = (_event: string, handler: (reduce: boolean) => void) => {
        onReduceMotionChanged = handler;
        return { remove: vi.fn() };
      };
      vi.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation(
        addReduceMotionListener as unknown as typeof AccessibilityInfo.addEventListener,
      );
      await mountScroller();
      act(() => {
        onReduceMotionChanged(true);
      });
      growContent();
      expect(scrollView.scrollToEnd).toHaveBeenCalledExactlyOnceWith({ animated: false });
    });

    it('stops listening for reduce-motion changes on unmount', async () => {
      vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
      const remove = vi.fn();
      vi.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({
        remove,
      } as unknown as ReturnType<typeof AccessibilityInfo.addEventListener>);
      const { unmount } = await mountScroller();
      unmount();
      expect(remove).toHaveBeenCalledOnce();
    });

    it('scrolls as soon as the content grows, so a later scroll event cannot cancel it', async () => {
      // An in-flight scroll animation keeps emitting onScroll after new content
      // arrives; those events must not drop the scroll for the new message.
      vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
      await mountScroller();
      growContent();
      scrollTo(0);
      await act(async () => {});
      expect(scrollView.scrollToEnd).toHaveBeenCalledExactlyOnceWith({ animated: true });
    });

    it('does not scroll once the reader has scrolled up into history', async () => {
      vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
      await mountScroller();
      scrollTo(0);
      growContent();
      expect(scrollView.scrollToEnd).not.toHaveBeenCalled();
    });

    it('resumes scrolling when the reader returns to the bottom', async () => {
      vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
      await mountScroller();
      scrollTo(0);
      scrollTo(720);
      growContent();
      expect(scrollView.scrollToEnd).toHaveBeenCalledExactlyOnceWith({ animated: true });
    });

    it('does not scroll when stickToBottom is disabled', async () => {
      vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
      await mountScroller({ stickToBottom: false });
      growContent();
      expect(scrollView.scrollToEnd).not.toHaveBeenCalled();
    });
  });
});
