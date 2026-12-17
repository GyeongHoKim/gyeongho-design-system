import { useTheme } from '@shopify/restyle';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { PanelCloseButton } from '../panelClose.js';
import { panelScrimProps } from '../scrim.js';
import { SketchBackground } from '../sketch/SketchBackground.js';
import { useSketch } from '../sketch/useSketch.js';
import { Box, PortalModal as Modal, Text } from '../theme/primitives.js';
import type { Theme } from '../theme/theme.js';
import { Calendar } from './Calendar.js';
import { Icon } from './Icon.js';

/** Props for {@link DatePicker}. */
export interface DatePickerProps {
  /** Visible, accessible label. */
  label: string;
  /** Controlled selected date. */
  value?: Date;
  /** Fires with the chosen date. */
  onChange?: (date: Date) => void;
  /** Shown on the field when no date is chosen. Defaults to `'Select date'`. */
  placeholder?: string;
  /** Earliest selectable date (inclusive). */
  minDate?: Date;
  /** Latest selectable date (inclusive). */
  maxDate?: Date;
  /** Disables the field. */
  disabled?: boolean;
  /** Test handle for queries. */
  testID?: string;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

/**
 * A hand-drawn date picker: a field that opens a {@link Calendar} in a `Modal`
 * (the RN portal counterpart to the web popover). Choosing a day sets the value
 * and closes the panel. Colours and sketch parameters come from `@ghds/tokens`
 * (`comp.datePicker.*`) via the Restyle theme.
 */
export function DatePicker({
  label,
  value,
  onChange,
  placeholder = 'Select date',
  minDate,
  maxDate,
  disabled = false,
  testID,
}: DatePickerProps) {
  const theme = useTheme<Theme>();
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);

  const { onLayout, size, drawable } = useSketch({
    inset: theme.borderWidths.default,
    roughness: theme.datePickerSketch.roughness,
    bowing: theme.datePickerSketch.bowing,
    radius: theme.borderRadii.md,
  });

  let strokeColor: string;
  let textColor: string;
  if (disabled) {
    strokeColor = theme.colors.datePickerFieldStrokeDisabled;
    textColor = theme.colors.datePickerTextDisabled;
  } else {
    strokeColor = focused
      ? theme.colors.datePickerFieldStrokeFocus
      : theme.colors.datePickerFieldStrokeDefault;
    textColor = value ? theme.colors.datePickerTextValue : theme.colors.datePickerTextPlaceholder;
  }

  // A field disabled while open closes, so no date can be picked (GHD-145).
  useEffect(() => {
    if (disabled) {
      setOpen(false);
    }
  }, [disabled]);

  const handleSelect = (date: Date) => {
    if (disabled) {
      return;
    }
    onChange?.(date);
    setOpen(false);
  };

  return (
    <Box>
      <Text variant="label" color="textSecondary" paddingBottom="xs">
        {label}
      </Text>
      <Pressable
        onPress={disabled ? undefined : () => setOpen(true)}
        onLayout={onLayout}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        disabled={disabled}
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled, expanded: open }}
        aria-expanded={open}
      >
        <Box
          flexDirection="row"
          alignItems="center"
          justifyContent="space-between"
          borderRadius="md"
          paddingHorizontal="md"
          paddingVertical="sm"
          backgroundColor={disabled ? 'datePickerFieldBgDisabled' : 'datePickerFieldBgDefault'}
        >
          <SketchBackground
            drawable={drawable}
            size={size}
            strokeColor={strokeColor}
            strokeWidth={theme.borderWidths.default}
          />
          <Text
            style={{
              color: textColor,
              fontFamily: theme.textVariants.body.fontFamily,
              fontSize: theme.textVariants.body.fontSize,
            }}
          >
            {value ? formatDate(value) : placeholder}
          </Text>
          <Icon
            name="calendar"
            size="sm"
            color={
              disabled ? theme.colors.datePickerTextDisabled : theme.colors.datePickerTextValue
            }
          />
        </Box>
      </Pressable>
      <Modal
        visible={open}
        // react-native-web gives the overlay `role="dialog"`; name it (GHD-117).
        accessibilityLabel={label}
        transparent
        // No fade: while one runs, react-native-web leaves the overlay's `aria-modal`
        // without a role. React and Web Components do not fade either (GHD-117).
        animationType="none"
        statusBarTranslucent
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setOpen(false)}
          {...panelScrimProps()}
          testID={testID ? `${testID}-scrim` : undefined}
        />
        <Box
          flex={1}
          alignItems="center"
          justifyContent="center"
          padding="lg"
          pointerEvents="box-none"
        >
          {/* Sized to the calendar, so the close button lines up with it, and
              aligned at the start of the overlay as the calendar aligns itself. */}
          <Box alignSelf="flex-start">
            <Calendar
              value={value}
              onChange={handleSelect}
              defaultMonth={value}
              minDate={minDate}
              maxDate={maxDate}
              testID={testID ? `${testID}-calendar` : undefined}
            />
            {/* Touch screen readers have no Escape key (GHD-120). */}
            <PanelCloseButton label="Close" onPress={() => setOpen(false)} />
          </Box>
        </Box>
      </Modal>
    </Box>
  );
}
