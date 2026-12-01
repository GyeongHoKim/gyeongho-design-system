import { createBox, createText } from '@shopify/restyle';
import {
  type ComponentProps,
  type ComponentPropsWithoutRef,
  createContext,
  createElement,
  forwardRef,
  useContext,
} from 'react';
import { type ColorValue, StyleSheet } from 'react-native';
import type { Theme } from './theme.js';

/** Theme-aware layout primitive. All style props are typed against `Theme`. */
export const Box = createBox<Theme>();

const RestyleText = createText<Theme>();

type RestyleTextProps = ComponentPropsWithoutRef<typeof RestyleText>;

/**
 * The colour of the nearest enclosing GHDS {@link Text}: a theme colour key
 * (`color` prop) or a raw colour from its `style`. Empty at the root, where the
 * theme's `textVariants.defaults` colour (`textPrimary`) applies.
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
 * enclosing colour instead, the way CSS `color` inherits on the web.
 *
 * The ref stays typed `unknown`, as `createText` types it, so a
 * React Native Web consumer can still pass a DOM element ref.
 */
export const Text = forwardRef<unknown, RestyleTextProps>(function Text(props, ref) {
  const inherited = useContext(InheritedTextColor);
  const ownStyleColor = StyleSheet.flatten(props.style)?.color;
  let color = props.color;
  let style = props.style;
  let value: InheritedColor;
  // A `style` colour is painted over the `color` prop, so it is what nests.
  if (ownStyleColor !== undefined) {
    value = { styleColor: ownStyleColor };
  } else if (color !== undefined) {
    value = { color };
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
});

export type BoxProps = ComponentProps<typeof Box>;
export type TextProps = ComponentProps<typeof Text>;
