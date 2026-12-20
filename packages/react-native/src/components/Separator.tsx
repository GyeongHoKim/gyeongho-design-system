import { useTheme } from '@shopify/restyle';
import { useMemo } from 'react';
import { View } from 'react-native';
import { HIDDEN_FROM_ACCESSIBILITY } from '../a11y.js';
import type { WebOnlyProps } from '../overlay.js';
import { sketchMidline } from '../sketch/options.js';
import { SketchBackground } from '../sketch/SketchBackground.js';
import { useMeasuredSeed } from '../sketch/useSketch.js';
import type { Theme } from '../theme/theme.js';

/** Orientation of a {@link Separator}. */
export type SeparatorOrientation = 'horizontal' | 'vertical';

/** Props for {@link Separator}. */
export interface SeparatorProps {
  /** Line direction. Defaults to `'horizontal'`. */
  orientation?: SeparatorOrientation;
  /**
   * Hides the line from assistive tech when it only decorates. Otherwise it is
   * exposed as a `separator` with its orientation. Defaults to `false`.
   */
  decorative?: boolean;
  /** Test handle for queries. */
  testID?: string;
}

// React Native's View props have no `aria-orientation`; react-native-web
// passes it through to the DOM.
function orientationProps(orientation: SeparatorOrientation): WebOnlyProps {
  return { 'aria-orientation': orientation } as WebOnlyProps;
}

/**
 * A hand-drawn separator (divider). A single sketchy line from
 * `@ghds/sketch-core` (rendered with `react-native-svg`) spans the measured
 * length.
 */
export function Separator({
  orientation = 'horizontal',
  decorative = false,
  testID,
}: SeparatorProps) {
  const theme = useTheme<Theme>();
  const { onLayout, size, seed } = useMeasuredSeed();

  const isVertical = orientation === 'vertical';
  const thickness = theme.borderWidths.default;

  const drawable = useMemo(
    () =>
      sketchMidline(size, orientation, {
        roughness: theme.sketch.roughness,
        bowing: theme.sketch.bowing,
        seed,
      }),
    [size, orientation, seed, theme.sketch.roughness, theme.sketch.bowing],
  );

  return (
    <View
      onLayout={onLayout}
      testID={testID}
      role={decorative ? 'none' : 'separator'}
      {...(decorative ? HIDDEN_FROM_ACCESSIBILITY : orientationProps(orientation))}
      style={
        isVertical
          ? { width: thickness, alignSelf: 'stretch' }
          : { height: thickness, alignSelf: 'stretch' }
      }
    >
      <SketchBackground
        drawable={drawable}
        size={size}
        strokeColor={theme.colors.separatorColor}
        strokeWidth={theme.borderWidths.default}
      />
    </View>
  );
}
