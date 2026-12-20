import { Picker } from '@react-native-picker/picker';
import { useTheme } from '@shopify/restyle';
import { useState } from 'react';
import type { TextStyle } from 'react-native';
import { SKETCH_CONTENT_STYLE, SketchBackground } from '../sketch/SketchBackground.js';
import { useSketch } from '../sketch/useSketch.js';
import { Box, Text } from '../theme/primitives.js';
import type { Theme } from '../theme/theme.js';

/** A single selectable option in a {@link NativeSelect}. */
export interface NativeSelectItem {
  /** Visible option text. */
  label: string;
  /** Value reported to `onValueChange` when chosen. */
  value: string;
  /**
   * Whether the option can be picked. Defaults to `true`. The native picker
   * cannot grey an option out, so a disabled option is dimmed; picking it emits
   * nothing, so a controlled value snaps back.
   */
  enabled?: boolean;
}

/** Props for {@link NativeSelect}. */
export interface NativeSelectProps {
  /** The options to show, in order. */
  items: NativeSelectItem[];
  /** Currently selected value. */
  selectedValue?: string;
  /** Fires with the chosen value. */
  onValueChange?: (value: string) => void;
  /** Visible label rendered above the control. */
  label?: string;
  /** Error message. When set, the field is marked invalid and the text announced. */
  error?: string;
  /** Placeholder shown as a leading, empty-valued option. */
  placeholder?: string;
  /** Disables the control and applies the disabled palette. */
  disabled?: boolean;
  /** Test handle for queries (applied to the picker). */
  testID?: string;
  /** Accessible label for the picker. */
  accessibilityLabel?: string;
}

/**
 * Wraps the platform picker (`@react-native-picker/picker`) and only restyles
 * the closed control. Prefer it on touch devices and for long lists; use
 * {@link Select} for a fully drawn listbox.
 */
export function NativeSelect({
  items,
  selectedValue,
  onValueChange,
  label,
  error,
  placeholder,
  disabled = false,
  testID,
  accessibilityLabel,
}: NativeSelectProps) {
  const theme = useTheme<Theme>();
  const [focused, setFocused] = useState(false);
  const hasError = error !== undefined && error !== '';

  const { onLayout, size, drawable } = useSketch({
    inset: theme.borderWidths.default,
    roughness: theme.nativeSelectSketch.roughness,
    bowing: theme.nativeSelectSketch.bowing,
    fillStyle: 'solid',
  });

  let strokeColor: string;
  if (hasError) {
    strokeColor = theme.colors.nativeSelectStrokeDanger;
  } else if (focused && !disabled) {
    strokeColor = theme.colors.nativeSelectStrokeFocus;
  } else {
    strokeColor = theme.colors.nativeSelectStrokeDefault;
  }

  const fillColor = disabled
    ? theme.colors.nativeSelectBgDisabled
    : theme.colors.nativeSelectBgDefault;

  // The sketchy box (SketchBackground) is the only frame. On native the Picker
  // has no border/fill of its own; on react-native-web it renders a real
  // <select> whose default border, background and focus outline would otherwise
  // double up with our box — strip all three. `outlineStyle` is a
  // react-native-web style extension not present in RN's core TextStyle, so the
  // web-only reset is applied through a cast; it is inert on native.
  const pickerReset = {
    backgroundColor: 'transparent',
    borderWidth: 0,
    outlineStyle: 'none',
  } as unknown as TextStyle;
  const textColor = disabled
    ? theme.colors.nativeSelectTextDisabled
    : theme.colors.nativeSelectTextValue;

  return (
    <Box gap="nativeSelectGap">
      {label !== undefined ? (
        <Text variant="label" color={hasError ? 'nativeSelectTextDanger' : 'nativeSelectTextLabel'}>
          {label}
        </Text>
      ) : null}
      <Box
        onLayout={onLayout}
        paddingHorizontal="nativeSelectHorizontal"
        paddingVertical="nativeSelectVertical"
        borderRadius="nativeSelect"
      >
        <SketchBackground
          drawable={drawable}
          size={size}
          strokeColor={strokeColor}
          fillColor={fillColor}
          strokeWidth={theme.borderWidths.default}
        />
        <Picker
          selectedValue={selectedValue ?? ''}
          enabled={!disabled}
          testID={testID}
          accessibilityLabel={accessibilityLabel ?? label}
          dropdownIconColor={
            disabled ? theme.colors.nativeSelectIconDisabled : theme.colors.nativeSelectIconDefault
          }
          onValueChange={(value) => {
            // The native picker lets a disabled option be picked.
            if (items.find((item) => item.value === value)?.enabled === false) {
              return;
            }
            onValueChange?.(value);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[SKETCH_CONTENT_STYLE, { color: textColor }, pickerReset]}
        >
          {placeholder !== undefined ? (
            <Picker.Item
              label={placeholder}
              value=""
              color={theme.colors.nativeSelectTextPlaceholder}
            />
          ) : null}
          {items.map((item) => (
            <Picker.Item
              key={item.value}
              label={item.label}
              value={item.value}
              color={item.enabled === false ? theme.colors.nativeSelectTextDisabled : textColor}
            />
          ))}
        </Picker>
      </Box>
      {hasError ? (
        <Text
          variant="caption"
          color="nativeSelectTextDanger"
          accessibilityLiveRegion="assertive"
          accessibilityRole="alert"
        >
          {error}
        </Text>
      ) : null}
    </Box>
  );
}
