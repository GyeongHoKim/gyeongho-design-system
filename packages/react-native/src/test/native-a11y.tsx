import { act } from '@testing-library/react';
import { type ComponentType, createElement, forwardRef, useEffect } from 'react';
import { vi } from 'vitest';

/**
 * Test-only stand-in for `Box` that surfaces a View's native-only
 * accessibility props in the DOM.
 *
 * `react-native-web` drops `accessible`, `accessibilityElementsHidden` and
 * `importantForAccessibility`, yet on iOS a View is only a VoiceOver element
 * when `accessible` is true: a label or role on a View without it is never
 * read. Swapping `Box` for this component in a test file:
 *
 * ```ts
 * vi.mock('../theme/primitives.js', async (importOriginal) => ({
 *   ...(await importOriginal<typeof import('../theme/primitives.js')>()),
 *   Box: (await import('../test/native-a11y.js')).NativeA11yBox,
 * }));
 * ```
 *
 * forwards those props as `data-accessible`, `data-accessibility-elements-hidden`
 * and `data-important-for-accessibility`, so tests can assert that a labelled
 * view is also `accessible` — the check the `react-native-svg` stub makes for
 * `Icon` (GHD-70, GHD-87).
 *
 * react-native-web never calls `onAccessibilityAction` either, so the double
 * keeps each Box's latest handler by testID for {@link fireAccessibilityAction}.
 *
 * `FocusableBox` is built from the real `Box` inside primitives.ts, so mocking
 * `Box` leaves it alone. Swap `FocusableBox` too when the view under test is
 * one, as Slider.test.tsx does.
 */
interface NativeA11yProps {
  accessible?: boolean;
  accessibilityElementsHidden?: boolean;
  importantForAccessibility?: string;
  dataSet?: Record<string, unknown>;
  testID?: string;
  onAccessibilityAction?: AccessibilityActionHandler;
}

type AccessibilityActionHandler = (event: { nativeEvent: { actionName: string } }) => void;

const accessibilityActionHandlers = new Map<string, AccessibilityActionHandler>();

/**
 * Run the `onAccessibilityAction` handler of the Box with `testID`, as
 * VoiceOver or TalkBack would for `actionName` (for example `increment`).
 */
export function fireAccessibilityAction(testID: string, actionName: string): void {
  const handler = accessibilityActionHandlers.get(testID);
  if (!handler) {
    throw new Error(
      `fireAccessibilityAction: no Box with testID ${testID} has onAccessibilityAction`,
    );
  }
  act(() => handler({ nativeEvent: { actionName } }));
}

const actual =
  await vi.importActual<typeof import('../theme/primitives.js')>('../theme/primitives.js');
const RealBox = actual.Box as unknown as ComponentType<NativeA11yProps>;

const NativeA11yBoxImpl = forwardRef<unknown, NativeA11yProps>(function NativeA11yBox(props, ref) {
  const {
    accessible,
    accessibilityElementsHidden,
    importantForAccessibility,
    dataSet,
    testID,
    onAccessibilityAction,
  } = props;
  useEffect(() => {
    if (!(testID && onAccessibilityAction)) {
      return;
    }
    accessibilityActionHandlers.set(testID, onAccessibilityAction);
    return () => {
      accessibilityActionHandlers.delete(testID);
    };
  }, [testID, onAccessibilityAction]);
  return createElement(RealBox, {
    ...props,
    ref,
    dataSet: { ...dataSet, accessible, accessibilityElementsHidden, importantForAccessibility },
  } as NativeA11yProps);
});

/** `Box` with its native-only accessibility props mirrored to `data-*` attributes. */
export const NativeA11yBox = NativeA11yBoxImpl as unknown as typeof actual.Box;
