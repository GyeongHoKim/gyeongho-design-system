import { useTheme } from '@shopify/restyle';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, type View } from 'react-native';
import { comboboxControlsProps, listboxRoleProps, optionRoleProps } from '../listbox.js';
import { useReturnFocusOnDismiss } from '../overlay.js';
import { PanelCloseButton } from '../panelClose.js';
import { panelScrimProps } from '../scrim.js';
import { SketchBackground } from '../sketch/SketchBackground.js';
import { useSketch } from '../sketch/useSketch.js';
import { Box, PortalModal as Modal, Text } from '../theme/primitives.js';
import type { Theme } from '../theme/theme.js';
import { Icon } from './Icon.js';
import type { SelectOption } from './Select.js';

/** Props for {@link Combobox}. */
export interface ComboboxProps {
  /** Visible, accessible label. */
  label: string;
  /** The selectable options. */
  options: SelectOption[];
  /** Controlled selected value. */
  value?: string;
  /** Fires with the chosen option value. */
  onValueChange?: (value: string) => void;
  /** Shown on the trigger when nothing is selected. */
  placeholder?: string;
  /** Placeholder for the search field. Defaults to `'Search…'`. */
  searchPlaceholder?: string;
  /** Shown when the filter matches no options. Defaults to `'No results'`. */
  emptyText?: string;
  /** Disables interaction. */
  disabled?: boolean;
  /** Test handle for queries. */
  testID?: string;
}

/**
 * A hand-drawn combobox: a searchable single-select. Tapping the trigger opens a
 * `Modal` panel (the same portal pattern as `Select`) with a `TextInput` filter
 * and the matching options. It reuses `Select`'s `SelectOption` shape and panel
 * treatment; the addition over `Select` is the case-insensitive label filter.
 * Colours and sketch parameters come from `@ghds/tokens` (`comp.combobox.*`).
 */
export function Combobox({
  label,
  options,
  value,
  onValueChange,
  placeholder,
  searchPlaceholder = 'Search…',
  emptyText = 'No results',
  disabled = false,
  testID,
}: ComboboxProps) {
  const theme = useTheme<Theme>();
  const [open, setOpen] = useState(false);
  const listboxId = useId();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const triggerRef = useRef<View>(null);
  // On the web, closing returns the focus to the trigger (GHD-122).
  const returnFocus = useReturnFocusOnDismiss(open, triggerRef);

  const { onLayout, size, drawable } = useSketch({
    inset: theme.borderWidths.default,
    roughness: theme.comboboxSketch.roughness,
    bowing: theme.comboboxSketch.bowing,
    radius: theme.borderRadii.md,
  });
  const {
    onLayout: onPanelLayout,
    size: panelSize,
    drawable: panelDrawable,
  } = useSketch({
    inset: theme.borderWidths.default,
    roughness: theme.comboboxSketch.roughness,
    bowing: theme.comboboxSketch.bowing,
    radius: theme.borderRadii.md,
  });

  const selectedOption = options.find((option) => option.value === value);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q === '') {
      return options;
    }
    return options.filter((option) => option.label.toLowerCase().includes(q));
  }, [options, query]);

  // A combobox disabled while open closes, so its options cannot be chosen.
  useEffect(() => {
    if (disabled) {
      setOpen(false);
      setFocused(false);
    }
  }, [disabled]);

  const handleOpen = () => {
    if (disabled) {
      return;
    }
    setQuery('');
    setOpen(true);
  };

  const handleSelect = (option: SelectOption) => {
    if (disabled || option.disabled) {
      return;
    }
    onValueChange?.(option.value);
    setOpen(false);
  };

  // The panel only opens while enabled, so its stroke never needs the disabled token.
  const panelStrokeColor = focused
    ? theme.colors.comboboxStrokeFocus
    : theme.colors.comboboxStrokeDefault;
  const triggerStrokeColor = disabled
    ? theme.colors.comboboxStrokeDisabled
    : theme.colors.comboboxStrokeDefault;

  let triggerTextColor: string;
  if (disabled) {
    triggerTextColor = theme.colors.comboboxTextDisabled;
  } else if (selectedOption) {
    triggerTextColor = theme.colors.comboboxTextValue;
  } else {
    triggerTextColor = theme.colors.comboboxTextPlaceholder;
  }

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
        testID={testID}
        accessibilityRole="combobox"
        {...comboboxControlsProps(listboxId, open)}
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
          style={{
            backgroundColor: disabled
              ? theme.colors.comboboxBgDisabled
              : theme.colors.comboboxBgDefault,
          }}
        >
          <SketchBackground
            drawable={drawable}
            size={size}
            strokeColor={triggerStrokeColor}
            strokeWidth={theme.borderWidths.default}
          />
          <Text
            style={{
              color: triggerTextColor,
              fontFamily: theme.textVariants.body.fontFamily,
              fontSize: theme.textVariants.body.fontSize,
            }}
          >
            {selectedOption?.label ?? placeholder}
          </Text>
          <Icon
            name="chevron-down"
            size="sm"
            color={disabled ? theme.colors.comboboxTextDisabled : theme.colors.comboboxTextValue}
          />
        </Box>
      </Pressable>
      {/* No fade, like Select and the React and Web Components listboxes. While
          react-native-web fades a Modal out, it leaves `aria-modal` without a
          role on the overlay (GHD-113). */}
      <Modal
        visible={open}
        // react-native-web gives the overlay `role="dialog"`; name it (GHD-113).
        accessibilityLabel={label}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={() => setOpen(false)}
        onDismiss={returnFocus}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setOpen(false)}
          {...panelScrimProps()}
          testID={testID ? `${testID}-scrim` : undefined}
        />
        <Box flex={1} justifyContent="center" padding="lg" pointerEvents="box-none">
          <Box
            onLayout={onPanelLayout}
            backgroundColor="comboboxListboxBg"
            borderRadius="md"
            padding="sm"
            style={{ maxHeight: 360 }}
          >
            <SketchBackground
              drawable={panelDrawable}
              size={panelSize}
              strokeColor={panelStrokeColor}
              strokeWidth={theme.borderWidths.default}
              shadowColor={theme.colors.borderSubtle}
            />
            <Box
              borderRadius="md"
              paddingHorizontal="md"
              paddingVertical="sm"
              marginBottom="sm"
              flexDirection="row"
              alignItems="center"
              gap="sm"
              style={{ borderWidth: theme.borderWidths.default, borderColor: panelStrokeColor }}
            >
              <Icon name="search" size="sm" color={theme.colors.comboboxStrokeDefault} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={searchPlaceholder}
                placeholderTextColor={theme.colors.comboboxTextPlaceholder}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                autoFocus
                accessibilityLabel={searchPlaceholder}
                testID={testID ? `${testID}-search` : undefined}
                style={{
                  flex: 1,
                  padding: 0,
                  color: theme.colors.comboboxTextValue,
                  fontFamily: theme.textVariants.body.fontFamily,
                  fontSize: theme.textVariants.body.fontSize,
                }}
              />
            </Box>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              {...listboxRoleProps(listboxId)}
              accessibilityLabel={label}
            >
              {filtered.length === 0 ? (
                <Box paddingVertical="sm" paddingHorizontal="sm">
                  <Text variant="body" color="comboboxTextEmpty">
                    {emptyText}
                  </Text>
                </Box>
              ) : (
                filtered.map((option) => {
                  const isSelected = option.value === value;
                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => handleSelect(option)}
                      disabled={option.disabled}
                      {...optionRoleProps(option.disabled)}
                      accessibilityState={{ selected: isSelected, disabled: option.disabled }}
                      aria-selected={isSelected}
                      style={{
                        paddingVertical: theme.spacing.sm,
                        paddingHorizontal: theme.spacing.md,
                        borderRadius: theme.borderRadii.sm,
                        backgroundColor: isSelected
                          ? theme.colors.comboboxOptionBgSelected
                          : theme.colors.transparent,
                      }}
                    >
                      <Text
                        style={{
                          color: option.disabled
                            ? theme.colors.comboboxOptionTextDisabled
                            : theme.colors.comboboxTextValue,
                          fontFamily: theme.textVariants.body.fontFamily,
                          fontSize: theme.textVariants.body.fontSize,
                        }}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })
              )}
            </ScrollView>
            {/* Touch screen readers have no Escape key (GHD-120). */}
            <PanelCloseButton label="Close" onPress={() => setOpen(false)} />
          </Box>
        </Box>
      </Modal>
    </Box>
  );
}
