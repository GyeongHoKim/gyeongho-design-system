import { ellipse, rectangle } from '@ghds/sketch-core';
import { useTheme } from '@shopify/restyle';
import { useCallback, useId, useMemo, useState } from 'react';
import { type GestureResponderEvent, PanResponder } from 'react-native';
import { useControllableState } from '../controllable.js';
import { SketchBackground } from '../sketch/SketchBackground.js';
import { useMeasuredSeed } from '../sketch/useSketch.js';
import { Box, FocusableBox, Text } from '../theme/primitives.js';
import type { Theme } from '../theme/theme.js';

/** Props for {@link Slider}. */
export interface SliderProps {
  /** Visible label, also used as the accessible name. */
  label: string;
  /** Controlled value. */
  value?: number;
  /** Initial value when uncontrolled. */
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  /** Fires with the next value while dragging. */
  onValueChange?: (value: number) => void;
  /** Disables interaction. */
  disabled?: boolean;
  /** Test handle for queries. */
  testID?: string;
}

const DEFAULT_MIN = 0;
const DEFAULT_MAX = 100;
const DEFAULT_STEP = 1;

/**
 * Hand-drawn range slider. React Native has no slider primitive, so dragging
 * uses `PanResponder`. The rail, fill and thumb are three sketch-core shapes
 * that share one measured box and seed, like Switch's thumb. Screen readers
 * adjust it through `accessibilityRole="adjustable"` and the
 * increment/decrement actions. One thumb, horizontal only.
 */
export function Slider({
  label,
  value,
  defaultValue,
  min = DEFAULT_MIN,
  max = DEFAULT_MAX,
  step = DEFAULT_STEP,
  onValueChange,
  disabled = false,
  testID,
}: SliderProps) {
  const theme = useTheme<Theme>();
  const [rawValue, commitValue] = useControllableState({
    value,
    defaultValue: defaultValue ?? min,
    onChange: onValueChange,
  });
  const [focused, setFocused] = useState(false);
  const labelId = `${useId()}-label`;
  // Clamp once, so the drawn thumb and the announced value agree when value
  // is outside [min, max].
  const currentValue = Math.min(max, Math.max(min, rawValue));

  const { onLayout, size, seed } = useMeasuredSeed();
  const sketchOptions = useMemo(
    () => ({
      roughness: theme.sliderSketch.roughness,
      bowing: theme.sliderSketch.bowing,
      seed,
      fillStyle: 'solid' as const,
    }),
    [theme.sliderSketch.roughness, theme.sliderSketch.bowing, seed],
  );

  const thumbSize = theme.sliderDimensions.thumbSize;
  const trackHeight = theme.sliderDimensions.trackHeight;
  const inset = theme.borderWidths.default;
  const percent = max > min ? Math.min(1, Math.max(0, (currentValue - min) / (max - min))) : 0;
  const railX = inset;
  const railY = (size.height - trackHeight) / 2 + inset;
  const railWidth = size.width - inset * 2;
  const railHeight = Math.max(1, trackHeight - inset * 2);
  const thumbCenterX = percent * (size.width - thumbSize) + thumbSize / 2;
  const thumbX = thumbCenterX - thumbSize / 2;
  const thumbY = (size.height - thumbSize) / 2;

  const rail = useMemo(() => {
    if (railWidth <= 0 || size.height <= 0) {
      return null;
    }
    return rectangle(railX, railY, railWidth, railHeight, sketchOptions);
  }, [railX, railY, railWidth, railHeight, size.height, sketchOptions]);

  const fill = useMemo(() => {
    const fillWidth = Math.max(0, Math.min(railWidth, thumbCenterX - railX));
    if (fillWidth <= 0 || size.height <= 0) {
      return null;
    }
    return rectangle(railX, railY, fillWidth, railHeight, sketchOptions);
  }, [railX, railY, railWidth, railHeight, thumbCenterX, size.height, sketchOptions]);

  const thumb = useMemo(() => {
    if (size.width <= 0 || size.height <= 0) {
      return null;
    }
    return ellipse(thumbX, thumbY, thumbSize, thumbSize, sketchOptions);
  }, [thumbX, thumbY, thumbSize, size, sketchOptions]);

  const railStroke = disabled
    ? theme.colors.sliderStrokeDisabled
    : theme.colors.sliderStrokeDefault;
  const railFill = disabled ? theme.colors.sliderBgRailDisabled : theme.colors.sliderBgRailDefault;
  const fillColor = disabled ? theme.colors.sliderBgFillDisabled : theme.colors.sliderBgFillDefault;
  const thumbFill = disabled
    ? theme.colors.sliderThumbBgDisabled
    : theme.colors.sliderThumbBgDefault;
  const thumbStroke = disabled
    ? theme.colors.sliderThumbStrokeDisabled
    : focused
      ? theme.colors.sliderThumbStrokeFocus
      : theme.colors.sliderThumbStrokeDefault;

  const clampToStep = useCallback(
    (raw: number): number => {
      const stepped = Math.round((raw - min) / step) * step + min;
      return Math.min(max, Math.max(min, stepped));
    },
    [min, max, step],
  );

  // locationX is relative to the track itself, so the track's position on
  // screen never has to be measured with measureInWindow(), and a move that
  // arrives before any measurement still maps correctly.
  const valueFromLocationX = useCallback(
    (locationX: number): number => {
      // The inverse of thumbCenterX: the thumb's centre travels from
      // thumbSize / 2 to width - thumbSize / 2, so a touch under the thumb
      // gives back its value.
      const travelWidth = size.width - thumbSize;
      if (travelWidth <= 0) {
        return currentValue;
      }
      const ratio = Math.min(1, Math.max(0, (locationX - thumbSize / 2) / travelWidth));
      return clampToStep(min + ratio * (max - min));
    },
    [size.width, thumbSize, currentValue, min, max, clampToStep],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !disabled,
        onMoveShouldSetPanResponder: () => !disabled,
        onPanResponderGrant: (evt: GestureResponderEvent) => {
          commitValue(valueFromLocationX(evt.nativeEvent.locationX));
        },
        onPanResponderMove: (evt: GestureResponderEvent) => {
          commitValue(valueFromLocationX(evt.nativeEvent.locationX));
        },
      }),
    [disabled, valueFromLocationX, commitValue],
  );

  const handleAccessibilityAction = (event: { nativeEvent: { actionName: string } }): void => {
    if (disabled) {
      return;
    }
    if (event.nativeEvent.actionName === 'increment') {
      commitValue(clampToStep(currentValue + step));
    } else if (event.nativeEvent.actionName === 'decrement') {
      commitValue(clampToStep(currentValue - step));
    }
  };

  return (
    <Box>
      <Text
        variant="label"
        color={disabled ? 'sliderTextDisabled' : 'sliderTextLabel'}
        paddingBottom="xs"
        nativeID={labelId}
      >
        {label}
      </Text>
      <FocusableBox
        onLayout={onLayout}
        height={thumbSize}
        justifyContent="center"
        testID={testID}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessible
        // react-native-web does not make role="slider" focusable, so set
        // tabIndex (web) and focusable (Android). Arrow keys do nothing on the
        // web yet: React Native's View has no onKeyDown and react-native-web
        // never fires onAccessibilityAction (see slider.mdx).
        focusable={!disabled}
        tabIndex={disabled ? -1 : 0}
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        // Ties the visible label to the slider, as the React Slider's
        // <label for> does, so a disabled slider's label is inactive too.
        aria-labelledby={labelId}
        accessibilityValue={{ min, max, now: currentValue }}
        // react-native-web reads only the flat aria-value* and aria-disabled
        // props, not accessibilityValue or accessibilityState.
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={currentValue}
        aria-disabled={disabled}
        accessibilityState={{ disabled }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={handleAccessibilityAction}
        {...panResponder.panHandlers}
      >
        <SketchBackground
          drawable={rail}
          size={size}
          strokeColor={railStroke}
          fillColor={railFill}
          strokeWidth={theme.borderWidths.default}
        />
        {fill && (
          <SketchBackground
            drawable={fill}
            size={size}
            strokeColor={fillColor}
            fillColor={fillColor}
            strokeWidth={theme.borderWidths.default}
          />
        )}
        {thumb && (
          <SketchBackground
            drawable={thumb}
            size={size}
            strokeColor={thumbStroke}
            fillColor={thumbFill}
            strokeWidth={theme.borderWidths.default}
          />
        )}
      </FocusableBox>
    </Box>
  );
}
