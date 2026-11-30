import { act, screen, waitFor } from '@testing-library/react';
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
 * a content-size change and observe how the component scrolls.
 */
const scrollView = vi.hoisted(() => ({
  scrollToEnd: vi.fn(),
  onContentSizeChange: undefined as ((width: number, height: number) => void) | undefined,
}));

vi.mock('react-native', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-native')>();
  interface ScrollViewDoubleProps {
    testID?: string;
    children?: ReactNode;
    onContentSizeChange?: (width: number, height: number) => void;
  }
  const ScrollView = forwardRef<
    { scrollToEnd: typeof scrollView.scrollToEnd },
    ScrollViewDoubleProps
  >(function ScrollViewDouble({ testID, children, onContentSizeChange }, ref) {
    scrollView.onContentSizeChange = onContentSizeChange;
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

describe('MessageScroller', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    scrollView.scrollToEnd.mockReset();
    scrollView.onContentSizeChange = undefined;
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

  it('jumps to the end without animating when reduce motion is on', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    renderWithTheme(
      <MessageScroller testID="log">
        <Text>Message</Text>
      </MessageScroller>,
    );
    growContent();
    await waitFor(() => expect(scrollView.scrollToEnd).toHaveBeenCalledWith({ animated: false }));
    expect(scrollView.scrollToEnd).not.toHaveBeenCalledWith({ animated: true });
  });

  it('animates the scroll to the end when reduce motion is off', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    renderWithTheme(
      <MessageScroller testID="log">
        <Text>Message</Text>
      </MessageScroller>,
    );
    growContent();
    await waitFor(() => expect(scrollView.scrollToEnd).toHaveBeenCalledWith({ animated: true }));
    expect(scrollView.scrollToEnd).not.toHaveBeenCalledWith({ animated: false });
  });

  it('does not scroll when stickToBottom is disabled', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    renderWithTheme(
      <MessageScroller stickToBottom={false} testID="log">
        <Text>Message</Text>
      </MessageScroller>,
    );
    growContent();
    await act(async () => {});
    expect(scrollView.scrollToEnd).not.toHaveBeenCalled();
  });
});
