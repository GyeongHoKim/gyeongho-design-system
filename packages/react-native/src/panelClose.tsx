import { useTheme } from '@shopify/restyle';
import {
  type ComponentProps,
  type ComponentType,
  type Ref,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Platform, Pressable, type View, type ViewStyle } from 'react-native';
import { Box, Text } from './theme/primitives.js';
import type { Theme } from './theme/theme.js';

/** Props for {@link PanelCloseButton}. */
export interface PanelCloseButtonProps {
  /** The button's text and accessible name; the label the scrim has on iOS and Android. */
  label: string;
  /** Closes the panel. */
  onPress: () => void;
  /** Test handle for queries. */
  testID?: string;
  /**
   * The button, for a panel that moves the focus to it; null on iOS and
   * Android. A named prop, not `ref`, which React 18 does not pass to a
   * function component.
   */
  buttonRef?: Ref<View>;
}

/**
 * React Native's types give `View` no `onFocus` or `onBlur` (they are on
 * `Pressable` and `TextInput`), but react-native-web passes them to the DOM for
 * any host view, as `Slider` relies on. Focus events bubble in React.
 */
const FocusableBox = Box as unknown as ComponentType<
  ComponentProps<typeof Box> & { onFocus?: () => void; onBlur?: () => void }
>;

/** Kept in the accessibility tree and in the tab order, but out of sight. */
const VISUALLY_HIDDEN: ViewStyle = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  opacity: 0,
};

/** The DOM methods this needs; the package builds without DOM types. */
interface PanelNode {
  parentElement: PanelNode | null;
  ownerDocument: { activeElement: unknown };
  contains(other: unknown): boolean;
  focus(): void;
  style: { outlineStyle: string };
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
  addEventListener(type: string, listener: (event: { target: unknown }) => void): void;
  removeEventListener(type: string, listener: (event: { target: unknown }) => void): void;
}

/**
 * A Close button for the end of a panel shown in a `Modal`, on the web only
 * (GHD-120).
 *
 * react-native-web renders a Modal as an `aria-modal` dialog, so screen
 * readers skip what is behind it, and on the web the scrim takes no focus
 * (`panelScrimProps`). Keyboard users close the panel with Escape. Touch
 * screen reader users (VoiceOver on iOS Safari, TalkBack on Android Chrome)
 * have no Escape key, so the panel needs a control of its own. The button is
 * out of sight until it takes the focus, so the panel looks the same as on
 * iOS and Android, where the scrim is the Close button and this renders
 * nothing. With the focus, it shows over the panel's bottom corner, on its own
 * surface, so the panel keeps its size and place.
 *
 * Put it last in the panel, as a direct child of the panel's container. The
 * Modal's focus trap focuses the first element whose `focus()` works as the
 * panel opens. When that is this button, as nothing else in the panel takes
 * focus, the focus goes to the panel instead, as React focuses its panel
 * (`tabIndex={-1}`), and the button stays out of sight. The handoff waits for
 * a microtask, as the trap checks that the element it focused kept the focus.
 */
export function PanelCloseButton(props: PanelCloseButtonProps) {
  if (Platform.OS !== 'web') {
    return null;
  }
  return <WebPanelCloseButton {...props} />;
}

function WebPanelCloseButton({ label, onPress, testID, buttonRef: ref }: PanelCloseButtonProps) {
  const theme = useTheme<Theme>();
  const [focused, setFocused] = useState(false);
  const buttonRef = useRef<View>(null);
  const setButton = useCallback(
    (node: View | null) => {
      buttonRef.current = node;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref],
  );

  useEffect(() => {
    const button = buttonRef.current as unknown as PanelNode | null;
    const wrapper = button?.parentElement;
    const panel = wrapper?.parentElement;
    if (!button || !panel) {
      return;
    }
    // A field the app focuses as the panel opens can take the focus first.
    let opening = !panel.contains(panel.ownerDocument.activeElement);
    const onPanelFocusIn = (event: { target: unknown }) => {
      if (!opening) {
        return;
      }
      opening = false;
      if (event.target !== button) {
        return;
      }
      void Promise.resolve().then(() => {
        if (button.ownerDocument.activeElement !== button) {
          return;
        }
        // Focusable only while it has the focus, so the trap does not focus
        // it in place of the panel's controls when Tab wraps. The panel is not
        // a control, so the browser draws no focus ring around it.
        panel.setAttribute('tabindex', '-1');
        panel.style.outlineStyle = 'none';
        // The button's own focusout, as the panel takes the focus, bubbles here.
        const onPanelFocusOut = (event: { target: unknown }) => {
          if (event.target !== panel) {
            return;
          }
          panel.removeAttribute('tabindex');
          panel.style.outlineStyle = '';
          panel.removeEventListener('focusout', onPanelFocusOut);
        };
        panel.addEventListener('focusout', onPanelFocusOut);
        panel.focus();
      });
    };
    panel.addEventListener('focusin', onPanelFocusIn);
    return () => panel.removeEventListener('focusin', onPanelFocusIn);
  }, []);

  return (
    <FocusableBox
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      // Shown over the panel's bottom corner, not in its flow, so the panel
      // keeps its size and place and the button stays where the panel is.
      style={
        focused
          ? { position: 'absolute', right: theme.spacing.xs, bottom: theme.spacing.xs }
          : VISUALLY_HIDDEN
      }
    >
      <Pressable
        ref={setButton}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        testID={testID}
        style={{
          paddingVertical: theme.spacing.xs,
          paddingHorizontal: theme.spacing.sm,
          borderRadius: theme.borderRadii.sm,
          borderWidth: theme.borderWidths.default,
          borderColor: theme.colors.borderFocus,
          // Its own surface, paired with the label, over whatever it covers.
          backgroundColor: theme.colors.bgSurface,
        }}
      >
        <Text variant="label" color="textPrimary">
          {label}
        </Text>
      </Pressable>
    </FocusableBox>
  );
}
