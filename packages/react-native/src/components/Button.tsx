import { useTheme } from '@shopify/restyle';
import { useState } from 'react';
import { type GestureResponderEvent, Pressable, type ViewStyle } from 'react-native';
import { SketchBackground } from '../sketch/SketchBackground.js';
import { useSketch } from '../sketch/useSketch.js';
import { Box, Text } from '../theme/primitives.js';
import type { Theme } from '../theme/theme.js';

/** Visual intent of a {@link Button}. */
export type ButtonVariant = 'primary' | 'danger';

/** Props for {@link Button}. */
export interface ButtonProps {
  /** Visible, accessible label. */
  label: string;
  /** Press handler. Ignored while `disabled`. */
  onPress?: (event: GestureResponderEvent) => void;
  /** Visual intent. Defaults to `'primary'`. */
  variant?: ButtonVariant;
  /** Disables interaction and applies the disabled token palette. */
  disabled?: boolean;
  /** Test handle for queries. */
  testID?: string;
  /** Supplementary a11y hint describing the action's outcome. */
  accessibilityHint?: string;
}

const CONTAINER_STYLE: ViewStyle = { alignSelf: 'flex-start' };

/**
 * Hand-drawn button. The sketchy outline + solid fill come from
 * `@ghds/sketch-core` (rendered with `react-native-svg`); every color, padding,
 * radius and sketch parameter is sourced from `@ghds/tokens` via the Restyle
 * theme. Press feedback swaps to the `active` background token without
 * regenerating the geometry, so the outline never shimmers.
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  testID,
  accessibilityHint,
}: ButtonProps) {
  const theme = useTheme<Theme>();
  const [pressed, setPressed] = useState(false);

  const { onLayout, size, drawable } = useSketch({
    inset: theme.borderWidths.default,
    roughness: theme.buttonSketch.roughness,
    bowing: theme.buttonSketch.bowing,
    // Solid, like the React Button and the primary gh-button, so the label
    // keeps 4.5:1 against its background (GHD-99).
    fillStyle: 'solid',
  });

  // Same tokens as the React Button: the outline is comp.button.stroke.<variant>
  // (neutral when disabled), and a press shows the `active` fill (GHD-104).
  let backgroundHex: string;
  let strokeHex: string;
  let textColorKey: 'buttonTextPrimary' | 'buttonTextDanger' | 'buttonTextDisabled';
  if (disabled) {
    backgroundHex = theme.colors.buttonBgPrimaryDisabled;
    strokeHex = theme.colors.buttonStrokeNeutral;
    textColorKey = 'buttonTextDisabled';
  } else if (variant === 'danger') {
    backgroundHex = pressed ? theme.colors.buttonBgDangerActive : theme.colors.buttonBgDanger;
    strokeHex = theme.colors.buttonStrokeDanger;
    textColorKey = 'buttonTextDanger';
  } else {
    backgroundHex = pressed ? theme.colors.buttonBgPrimaryActive : theme.colors.buttonBgPrimary;
    strokeHex = theme.colors.buttonStrokePrimary;
    textColorKey = 'buttonTextPrimary';
  }

  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      onLayout={onLayout}
      disabled={disabled}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      style={CONTAINER_STYLE}
    >
      <SketchBackground
        drawable={drawable}
        size={size}
        strokeColor={strokeHex}
        fillColor={backgroundHex}
        fillRendering="fill"
        strokeWidth={theme.borderWidths.default}
      />
      <Box
        paddingHorizontal="buttonHorizontal"
        paddingVertical="buttonVertical"
        backgroundColor="transparent"
      >
        <Text variant="label" color={textColorKey} textAlign="center">
          {label}
        </Text>
      </Box>
    </Pressable>
  );
}
