import { createBox, createText } from '@shopify/restyle';
import {
  type ComponentProps,
  type ComponentPropsWithoutRef,
  createContext,
  createElement,
  forwardRef,
  useContext,
} from 'react';
import type { Text as RNText } from 'react-native';
import type { Theme } from './theme.js';

/** Theme-aware layout primitive. All style props are typed against `Theme`. */
export const Box = createBox<Theme>();

const RestyleText = createText<Theme>();

type RestyleTextProps = ComponentPropsWithoutRef<typeof RestyleText>;

/**
 * The colour of the nearest enclosing GHDS {@link Text}. `undefined` at the
 * root, where the theme's `textVariants.defaults` colour (`textPrimary`) applies.
 */
const InheritedTextColor = createContext<RestyleTextProps['color']>(undefined);

/**
 * Theme-aware text primitive driven by `textVariants` from the GHDS theme.
 *
 * Text that sets no colour takes `textPrimary` from `textVariants.defaults`, so
 * it stays readable on both themes. Text nested inside another GHDS Text — even
 * through a layout `Box`, as with a `Marker` inside a `Bubble` — inherits the
 * enclosing colour instead, the way CSS `color` inherits on the web.
 */
export const Text = forwardRef<RNText, RestyleTextProps>(function Text(props, ref) {
  const inherited = useContext(InheritedTextColor);
  const color = props.color ?? inherited;
  return createElement(
    InheritedTextColor.Provider,
    { value: color },
    createElement(RestyleText, { ...props, color, ref }),
  );
});

export type BoxProps = ComponentProps<typeof Box>;
export type TextProps = ComponentProps<typeof Text>;
