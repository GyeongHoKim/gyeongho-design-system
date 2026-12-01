import { createBox, createText, useResponsiveProp, useTheme } from '@shopify/restyle';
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
 * pass `color` (or a `style` colour) to match the parent.
 *
 * The ref stays typed `unknown`, as `createText` types it, so a
 * React Native Web consumer can still pass a DOM element ref.
 */
export const Text = forwardRef<unknown, RestyleTextProps>(function Text(props, ref) {
  const inherited = useContext(InheritedTextColor);
  const theme = useTheme<Theme>();
  const variant = useResponsiveProp(props.variant);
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
});

export type BoxProps = ComponentProps<typeof Box>;
export type TextProps = ComponentProps<typeof Text>;
