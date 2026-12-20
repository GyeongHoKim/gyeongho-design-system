import { createBox, createText, useResponsiveProp, useTheme } from '@shopify/restyle';
import {
  type ComponentProps,
  type ComponentPropsWithoutRef,
  type ComponentType,
  createContext,
  createElement,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useContext,
} from 'react';
import { type ColorValue, Modal, type ModalProps, StyleSheet } from 'react-native';
import type { Theme } from './theme.js';

/** Theme-aware layout primitive. All style props are typed against `Theme`. */
export const Box = createBox<Theme>();

/**
 * {@link Box} with `onFocus` and `onBlur`. React Native types them only on
 * `Pressable` and `TextInput`, but react-native-web passes them to the DOM for
 * any host view, which is how a web build shows a focus ring on a plain view.
 * Focus events bubble in React, so a handler here also hears its children.
 */
export const FocusableBox = Box as unknown as ComponentType<
  ComponentProps<typeof Box> & { onFocus?: () => void; onBlur?: () => void }
>;

const RestyleText = createText<Theme>();

type RestyleTextProps = ComponentPropsWithoutRef<typeof RestyleText>;

/**
 * The colour of the nearest enclosing GHDS {@link Text}: a theme colour key
 * (its `color` prop or its variant's colour) or a raw colour from its `style`.
 * Empty at the root, where the theme's `textVariants.defaults` colour
 * (`textPrimary`) applies.
 */
interface InheritedColor {
  color?: RestyleTextProps['color'];
  styleColor?: ColorValue;
}

const InheritedTextColor = createContext<InheritedColor>({});

/**
 * Theme-aware text primitive driven by `textVariants` from the GHDS theme.
 *
 * Text that sets no colour takes `textPrimary` from `textVariants.defaults`, so
 * it stays readable on both themes. Text nested inside another GHDS Text — even
 * through a layout `Box`, as with a `Marker` inside a `Bubble` — inherits the
 * enclosing colour instead, the way CSS `color` inherits on the web. The
 * enclosing colour is its `style` colour, its `color` prop or the colour its
 * variant sets, in that order. A Text whose own variant sets a colour keeps it.
 *
 * Only an enclosing GHDS Text is tracked: inside a plain react-native `Text`,
 * pass `color` (or a `style` colour) to match the parent. GHDS overlays reset
 * the inherited colour at their portal; wrap your own portal's content in
 * {@link TextColorReset} to do the same.
 *
 * The ref stays typed `unknown`, as `createText` types it, so a
 * React Native Web consumer can still pass a DOM element ref.
 */
export const Text = forwardRef<unknown, RestyleTextProps>(function Text(props, ref) {
  const theme = useTheme<Theme>();
  // Only a responsive variant on a theme with breakpoints depends on the window
  // size. Restyle skips `useWindowDimensions` without breakpoints (it runs per
  // Text and costs a listener plus a re-render on every resize), so subscribe
  // only in that case and read a plain variant directly otherwise.
  // GHDS's `Theme` type has no breakpoints, but a consumer's theme may add them.
  const { breakpoints } = theme as { breakpoints?: unknown };
  if (breakpoints !== undefined && typeof props.variant === 'object' && props.variant !== null) {
    return createElement(ResponsiveText, { textProps: props, forwardedRef: ref });
  }
  return createElement(ColoredText, {
    textProps: props,
    forwardedRef: ref,
    variant: props.variant,
  });
});

interface InnerTextProps {
  textProps: RestyleTextProps;
  forwardedRef: ForwardedRef<unknown>;
}

/** Resolves a responsive variant for the current window size, then renders. */
function ResponsiveText({ textProps, forwardedRef }: InnerTextProps) {
  const variant = useResponsiveProp(textProps.variant);
  return createElement(ColoredText, { textProps, forwardedRef, variant });
}

/** Renders `textProps` with the colour resolved from an already-resolved `variant`. */
function ColoredText({
  textProps: props,
  forwardedRef: ref,
  variant: resolved,
}: InnerTextProps & { variant: unknown }) {
  const theme = useTheme<Theme>();
  const variant = typeof resolved === 'string' ? resolved : undefined;
  const inherited = useContext(InheritedTextColor);
  // A custom theme may give any variant a colour, so read it loosely.
  const variants = theme.textVariants as Record<string, { color?: RestyleTextProps['color'] }>;
  const variantColor =
    variant !== undefined && variant !== 'defaults' ? variants[variant]?.color : undefined;
  const ownStyleColor = StyleSheet.flatten(props.style)?.color;
  let color = props.color;
  let style = props.style;
  let value: InheritedColor;
  // A `style` colour is painted over the `color` prop, which in turn wins over
  // the variant's colour, so the first one set is what nests.
  if (ownStyleColor !== undefined) {
    value = { styleColor: ownStyleColor };
  } else if (color !== undefined) {
    value = { color };
  } else if (variantColor !== undefined) {
    value = { color: variantColor };
  } else {
    color = inherited.color;
    if (inherited.styleColor !== undefined) style = [{ color: inherited.styleColor }, style];
    value = inherited;
  }
  return createElement(
    InheritedTextColor.Provider,
    { value },
    createElement(RestyleText, { ...props, color, style, ref }),
  );
}

/**
 * Resets the inherited GHDS {@link Text} colour for its children, so Text
 * inside starts again from `textPrimary`.
 *
 * React context follows the React tree into a portal, so without this a Text
 * inside an overlay opened from within a coloured Text (a lightbox `Modal` in
 * a sent `Bubble`) would take that colour — white on a white panel. Native
 * text inheritance and CSS `color` both stop at the portal; GHDS overlays reset
 * here for the same reason. Wrap the content of your own portal (a react-native
 * `Modal`, a portal library) in this when it can open inside a coloured Text.
 */
export function TextColorReset({ children }: { children?: ReactNode }) {
  return createElement(InheritedTextColor.Provider, { value: {} }, children);
}

/**
 * React Native's `Modal` with the inherited GHDS {@link Text} colour reset (see
 * {@link TextColorReset}). Every GHDS overlay renders through this, not `Modal`.
 *
 * The overlay is transparent because each panel draws its own scrim. It does
 * not fade or slide: while an animation runs, react-native-web leaves the
 * overlay's `aria-modal` without the `dialog` role. The React and Web
 * Components overlays do not animate either (GHD-117).
 */
export function PortalModal(props: Omit<ModalProps, 'transparent' | 'animationType'>) {
  return createElement(
    TextColorReset,
    null,
    createElement(Modal, { ...props, transparent: true, animationType: 'none' }),
  );
}

export type BoxProps = ComponentProps<typeof Box>;
export type TextProps = ComponentProps<typeof Text>;
