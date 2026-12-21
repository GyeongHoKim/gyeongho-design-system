import { forwardRef, type ReactNode, useImperativeHandle } from 'react';
import type * as ReactNative from 'react-native';
import { vi } from 'vitest';

// jsdom has no layout, so react-native-web's ScrollView never reports a content
// size and never scrolls. The double records its latest scroll callbacks for a
// test to call, and its ref methods are spies.

/** The fields of a scroll event that the components read. */
export interface ScrollEventDouble {
  nativeEvent: {
    contentOffset: { x: number; y: number };
    contentSize: { width: number; height: number };
    layoutMeasurement: { width: number; height: number };
  };
}

interface ScrollViewDoubleProps {
  testID?: string;
  focusable?: boolean;
  children?: ReactNode;
  onLayout?: (event: ReactNative.LayoutChangeEvent) => void;
  onContentSizeChange?: (width: number, height: number) => void;
  onScroll?: (event: ScrollEventDouble) => void;
}

interface ScrollViewDoubleHandle {
  scrollTo: typeof scrollView.scrollTo;
  scrollToEnd: typeof scrollView.scrollToEnd;
}

/** The spied ref methods and the latest scroll callbacks of the rendered double. */
export const scrollView = {
  scrollTo: vi.fn(),
  scrollToEnd: vi.fn(),
  onContentSizeChange: undefined as ScrollViewDoubleProps['onContentSizeChange'],
  onScroll: undefined as ScrollViewDoubleProps['onScroll'],
};

/** Clear the spies and the recorded callbacks; call it after each test. */
export function resetScrollViewDouble(): void {
  scrollView.scrollTo.mockReset();
  scrollView.scrollToEnd.mockReset();
  scrollView.onContentSizeChange = undefined;
  scrollView.onScroll = undefined;
}

// The real View, handed in by withScrollViewDouble. Importing `react-native`
// here would load the module the test is mocking.
let View: typeof ReactNative.View;

const ScrollViewDouble = forwardRef<ScrollViewDoubleHandle, ScrollViewDoubleProps>(
  function ScrollViewDouble(
    { testID, focusable, children, onLayout, onContentSizeChange, onScroll },
    ref,
  ) {
    scrollView.onContentSizeChange = onContentSizeChange;
    scrollView.onScroll = onScroll;
    useImperativeHandle(ref, () => ({
      scrollTo: scrollView.scrollTo,
      scrollToEnd: scrollView.scrollToEnd,
    }));
    return (
      <View testID={testID} focusable={focusable} onLayout={onLayout}>
        {children}
      </View>
    );
  },
);

/**
 * `react-native` with its ScrollView replaced by the double. The double
 * renders a plain View that keeps `onLayout`, so `fireLayout` works on it.
 * vi.mock hoists its factory above the test file's imports, so the factory
 * imports this module itself.
 *
 * ```ts
 * vi.mock('react-native', async (importOriginal) => {
 *   const { withScrollViewDouble } = await import('../test/scrollViewDouble.js');
 *   return withScrollViewDouble(await importOriginal());
 * });
 * ```
 */
export function withScrollViewDouble(actual: typeof ReactNative) {
  View = actual.View;
  return { ...actual, ScrollView: ScrollViewDouble };
}
