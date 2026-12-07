import { useTheme } from '@shopify/restyle';
import { useId, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, type View } from 'react-native';
import { comboboxControlsProps, listboxRoleProps, optionRoleProps } from '../listbox.js';
import { panelScrimProps } from '../scrim.js';
import { SketchBackground } from '../sketch/SketchBackground.js';
import { useSketch } from '../sketch/useSketch.js';
import { Box, PortalModal as Modal, Text } from '../theme/primitives.js';
import type { Theme } from '../theme/theme.js';
import { Icon } from './Icon.js';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

/** Props for {@link Select}. */
export interface SelectProps {
  /** Visible, accessible label — required (there is no separate label element on RN). */
  label: string;
  /** The selectable options. Data-driven (like Web Components), not children composition. */
  options: SelectOption[];
  /** Controlled selected value. */
  value?: string;
  onValueChange?: (value: string) => void;
  /** Shown when nothing is selected. */
  placeholder?: string;
  /** Disables interaction. */
  disabled?: boolean;
  /** Test handle for queries. */
  testID?: string;
}

const ESTIMATED_ROW_HEIGHT = 40;
const MAX_ESTIMATED_PANEL_HEIGHT = 320;

/**
 * Hand-drawn single-select dropdown. Unlike floating-ui-positioned React/Web
 * Components, there is no floating-ui binding for React Native — the panel is
 * a `Modal` (a real `createPortal`-to-body + full-viewport overlay on
 * react-native-web, confirmed via reading its source) with a single below/
 * above flip heuristic based on `View.measureInWindow()` and an *estimated*
 * (not measured-after-render) panel height — the same "good enough for v1,
 * don't over-engineer" scope already applied to `Textarea`'s `autoResize`.
 * The trigger has `accessibilityRole="combobox"` and `aria-expanded`. On the
 * web the panel is a `listbox` of `option`s, like React and Web Components;
 * iOS and Android keep `menu` and `menuitem`, the roles they announce. See
 * `listboxRoleProps`, `optionRoleProps` and `comboboxControlsProps` (GHD-113).
 */
export function Select({
  label,
  options,
  value,
  onValueChange,
  placeholder,
  disabled = false,
  testID,
}: SelectProps) {
  const theme = useTheme<Theme>();
  const { height: windowHeight } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const listboxId = useId();
  const [focused, setFocused] = useState(false);
  const [anchor, setAnchor] = useState({ top: 0, left: 0, width: 0, height: 0 });
  const triggerRef = useRef<View>(null);
  const optionRefs = useRef(new Map<string, View>());
  // Whether the panel has just opened and its initial focus is still to come.
  const initialFocusPending = useRef(false);

  const { onLayout, size, drawable } = useSketch({
    inset: theme.borderWidths.default,
    roughness: theme.selectSketch.roughness,
    bowing: theme.selectSketch.bowing,
    radius: theme.borderRadii.sm,
  });

  const {
    onLayout: onPanelLayout,
    size: panelSize,
    drawable: panelDrawable,
  } = useSketch({
    inset: theme.borderWidths.default,
    roughness: theme.selectSketch.roughness,
    bowing: theme.selectSketch.bowing,
    radius: theme.borderRadii.md,
    elevation: theme.selectSketch.elevation,
  });

  const selectedOption = options.find((option) => option.value === value);

  let strokeColor: string;
  if (disabled) {
    strokeColor = theme.colors.selectTriggerStrokeDisabled;
  } else if (focused) {
    strokeColor = theme.colors.selectTriggerStrokeFocus;
  } else {
    strokeColor = theme.colors.selectTriggerStrokeDefault;
  }

  const handleOpen = () => {
    if (disabled) {
      return;
    }
    triggerRef.current?.measureInWindow((x, y, width, height) => {
      setAnchor({ top: y, left: x, width, height });
      initialFocusPending.current = Platform.OS === 'web';
      setOpen(true);
    });
  };

  // The option that gets focus when the panel opens: the selected one, or the
  // first enabled one, as React and Web Components highlight (GHD-119).
  const initialFocusValue =
    options.find((option) => option.value === value && !option.disabled)?.value ??
    options.find((option) => !option.disabled)?.value;

  // Once the Modal is active, react-native-web's focus trap focuses the first
  // focusable element in the panel: the first enabled option, as the scrim
  // and disabled options take no focus on the web. The first option to get
  // focus after opening hands it to the initial one. This follows the trap,
  // so it also works when the trap runs late, as it does inside another Modal.
  // The handoff waits for a microtask: the trap checks that the element it
  // focused kept the focus, and tries the next one if not. iOS and Android
  // have no keyboard focus to move; their screen readers start in the Modal.
  const handleOptionFocus = (option: SelectOption) => {
    if (!initialFocusPending.current) {
      return;
    }
    initialFocusPending.current = false;
    if (initialFocusValue !== undefined && option.value !== initialFocusValue) {
      const target = initialFocusValue;
      void Promise.resolve().then(() => optionRefs.current.get(target)?.focus());
    }
  };

  const handleSelect = (option: SelectOption) => {
    if (option.disabled) {
      return;
    }
    onValueChange?.(option.value);
    setOpen(false);
  };

  // Every option renders a row, including disabled ones — the estimate must
  // match `options.map(...)` below, not just the enabled subset.
  const estimatedPanelHeight = Math.min(
    options.length * ESTIMATED_ROW_HEIGHT,
    MAX_ESTIMATED_PANEL_HEIGHT,
  );
  const spaceBelow = windowHeight - (anchor.top + anchor.height);
  const openAbove = spaceBelow < estimatedPanelHeight && anchor.top > estimatedPanelHeight;
  const panelTop = openAbove
    ? anchor.top - estimatedPanelHeight - theme.spacing.xs
    : anchor.top + anchor.height + theme.spacing.xs;

  return (
    <Box>
      <Text variant="label" color="textSecondary" paddingBottom="xs">
        {label}
      </Text>
      <Pressable
        ref={triggerRef}
        onPress={handleOpen}
        onLayout={onLayout}
        disabled={disabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        testID={testID}
        accessibilityRole="combobox"
        {...comboboxControlsProps(listboxId, open)}
        accessibilityLabel={label}
        accessibilityState={{ disabled, expanded: open }}
        // `accessibilityState.expanded` has no React Native Web equivalent
        // mapping (unlike `disabled`, which RNW derives `aria-disabled` from) —
        // `aria-expanded` must be set directly for the web target.
        aria-expanded={open}
      >
        <Box
          flexDirection="row"
          alignItems="center"
          justifyContent="space-between"
          borderRadius="sm"
          paddingHorizontal="md"
          paddingVertical="sm"
          style={{
            backgroundColor: disabled
              ? theme.colors.selectTriggerBgDisabled
              : theme.colors.selectTriggerBgDefault,
          }}
        >
          <SketchBackground
            drawable={drawable}
            size={size}
            strokeColor={strokeColor}
            strokeWidth={theme.borderWidths.default}
          />
          <Text
            style={{
              color: selectedOption
                ? disabled
                  ? theme.colors.selectTriggerTextDisabled
                  : theme.colors.selectTriggerTextDefault
                : theme.colors.selectTriggerTextPlaceholder,
              fontFamily: theme.textVariants.body.fontFamily,
              fontSize: theme.textVariants.body.fontSize,
            }}
          >
            {selectedOption?.label ?? placeholder}
          </Text>
          <Icon name="chevron-down" size="sm" color={strokeColor} />
        </Box>
      </Pressable>
      <Modal
        visible={open}
        // react-native-web gives the overlay `role="dialog"`; name it (GHD-113).
        accessibilityLabel={label}
        transparent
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
          onLayout={onPanelLayout}
          style={{ position: 'absolute', top: panelTop, left: anchor.left, width: anchor.width }}
          backgroundColor="bgSurface"
          borderRadius="md"
          padding="xs"
          {...listboxRoleProps(listboxId)}
          accessibilityLabel={label}
        >
          <SketchBackground
            drawable={panelDrawable}
            size={panelSize}
            strokeColor={theme.colors.selectPanelStroke}
            strokeWidth={theme.borderWidths.default}
            shadowColor={theme.colors.borderSubtle}
          />
          {options.map((option) => {
            const isSelected = option.value === value;
            return (
              <Pressable
                key={option.value}
                ref={(node) => {
                  if (node) {
                    optionRefs.current.set(option.value, node);
                  } else {
                    optionRefs.current.delete(option.value);
                  }
                }}
                onPress={() => handleSelect(option)}
                onFocus={() => handleOptionFocus(option)}
                disabled={option.disabled}
                {...optionRoleProps(option.disabled)}
                accessibilityState={{ selected: isSelected, disabled: option.disabled }}
                aria-selected={isSelected}
                style={{
                  paddingVertical: theme.spacing.xs,
                  paddingHorizontal: theme.spacing.sm,
                  borderRadius: theme.borderRadii.sm,
                  backgroundColor: isSelected
                    ? theme.colors.selectOptionBgSelected
                    : theme.colors.transparent,
                }}
              >
                <Text
                  style={{
                    color: option.disabled
                      ? theme.colors.selectOptionTextDisabled
                      : isSelected
                        ? theme.colors.selectOptionTextSelected
                        : theme.colors.selectOptionTextDefault,
                    fontFamily: theme.textVariants.body.fontFamily,
                    fontSize: theme.textVariants.body.fontSize,
                  }}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </Box>
      </Modal>
    </Box>
  );
}
