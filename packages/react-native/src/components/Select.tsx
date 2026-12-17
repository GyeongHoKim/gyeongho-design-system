import { useTheme } from '@shopify/restyle';
import {
  type ComponentPropsWithRef,
  type ComponentType,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import {
  type LayoutChangeEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  type View,
} from 'react-native';
import { comboboxControlsProps, listboxRoleProps, optionRoleProps } from '../listbox.js';
import { PanelCloseButton } from '../panelClose.js';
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

/** The DOM node methods {@link movedBackwards} needs; the package builds without DOM types. */
interface PositionedNode {
  contains(other: unknown): boolean;
  compareDocumentPosition(other: unknown): number;
}

/** `Node.DOCUMENT_POSITION_PRECEDING`. */
const DOCUMENT_POSITION_PRECEDING = 2;

function isPositionedNode(node: unknown): node is PositionedNode {
  return (
    typeof node === 'object' &&
    node !== null &&
    typeof (node as PositionedNode).contains === 'function' &&
    typeof (node as PositionedNode).compareDocumentPosition === 'function'
  );
}

/** Whether focus that reached `area` from `from` came from inside it or from before it. */
function movedBackwards(area: unknown, from: unknown): boolean {
  if (!isPositionedNode(area) || !isPositionedNode(from)) {
    return false;
  }
  return (
    area.contains(from) || (area.compareDocumentPosition(from) & DOCUMENT_POSITION_PRECEDING) !== 0
  );
}

/**
 * React Native's types give `ScrollView` no `onFocus` (it is on `Pressable` and
 * `TextInput`), but react-native-web passes it to the DOM for any host view,
 * as `Slider` relies on. Only the web has keyboard focus to follow.
 */
const FocusableScrollView = ScrollView as unknown as ComponentType<
  ComponentPropsWithRef<typeof ScrollView> & {
    onFocus?: (event: { target: unknown; currentTarget: unknown; relatedTarget?: unknown }) => void;
  }
>;

/**
 * Hand-drawn single-select dropdown. Unlike floating-ui-positioned React/Web
 * Components, there is no floating-ui binding for React Native — the panel is
 * a `Modal` (a real `createPortal`-to-body + full-viewport overlay on
 * react-native-web, confirmed via reading its source) with a single below/
 * above flip heuristic based on `View.measureInWindow()` and an *estimated*
 * (not measured-after-render) panel height — the same "good enough for v1,
 * don't over-engineer" scope already applied to `Textarea`'s `autoResize`.
 * Like React and Web Components, the panel is capped at the space left on
 * its side of the trigger and its options scroll; opening scrolls the
 * initially focused option into view (GHD-121).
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
  // The options' full height, measured in the scroll area; 0 until it lays out.
  const [contentHeight, setContentHeight] = useState(0);
  const triggerRef = useRef<View>(null);
  const optionRefs = useRef(new Map<string, View>());
  // Whether the panel has just opened and its initial focus is still to come.
  const initialFocusPending = useRef(false);
  const scrollRef = useRef<ScrollView>(null);
  // On the web the listbox is the scroll area, which holds only options: the
  // panel's Close button comes after it (GHD-120). iOS and Android have no
  // such button, and on Android a role on a ScrollView would change the class
  // accessibility services tell a scroll container by, so there the panel
  // keeps the role.
  const listboxOnScrollArea = Platform.OS === 'web';
  const listboxProps = { ...listboxRoleProps(listboxId), accessibilityLabel: label };
  const closeRef = useRef<View>(null);
  // Whether the panel has just opened and the initial option is still to be
  // scrolled into view, with the layouts that scroll needs.
  const initialScrollPending = useRef(false);
  const scrollViewportHeight = useRef(0);
  const initialRow = useRef<{ y: number; height: number } | null>(null);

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

  let triggerTextColor: string;
  if (disabled) {
    triggerTextColor = theme.colors.selectTriggerTextDisabled;
  } else if (selectedOption) {
    triggerTextColor = theme.colors.selectTriggerTextDefault;
  } else {
    triggerTextColor = theme.colors.selectTriggerTextPlaceholder;
  }

  // A select disabled while open closes, so no option can be chosen. The panel
  // opens only once the trigger is measured, so a press still waiting for that
  // is dropped too (GHD-145).
  const openRequest = useRef(0);
  useEffect(() => {
    if (disabled) {
      openRequest.current += 1;
      setOpen(false);
    }
  }, [disabled]);

  const handleOpen = () => {
    if (disabled) {
      return;
    }
    openRequest.current += 1;
    const request = openRequest.current;
    triggerRef.current?.measureInWindow((x, y, width, height) => {
      if (request !== openRequest.current) {
        return;
      }
      setAnchor({ top: y, left: x, width, height });
      setContentHeight(0);
      initialFocusPending.current = Platform.OS === 'web';
      initialScrollPending.current = true;
      scrollViewportHeight.current = 0;
      initialRow.current = null;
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
  // and disabled options take no focus on the web, or in Firefox the options'
  // scroll area itself (GHD-121). The first focus in the scroll area after
  // opening, which focus events bubble to, hands it to the initial option.
  // This follows the trap, so it also works when the trap runs late, as it
  // does inside another Modal. The handoff waits for a microtask: the trap
  // checks that the element it focused kept the focus, and tries the next
  // one if not. iOS and Android have no keyboard focus to move; their screen
  // readers start in the Modal.
  //
  // Firefox also puts the scroll area in the tab order, just before the
  // options, and the trap focuses it in Firefox and Chromium when Tab wraps
  // around the panel. When the scroll area itself takes the focus after
  // that, it goes on, as the panel wrapped before it had a scroll area.
  // Focus that came from inside it (Shift+Tab from the first option in
  // Firefox) or from before it (the trap after Shift+Tab reached the bracket
  // before the panel) moved backwards, to the panel's last control: the
  // Close button on the web (GHD-120), or else the last option. Focus from
  // after it (the bracket after the panel) moved forwards, to the first
  // option.
  const handlePanelFocus = (event: {
    target: unknown;
    currentTarget: unknown;
    relatedTarget?: unknown;
  }) => {
    let target: View | null | undefined;
    if (initialFocusPending.current) {
      initialFocusPending.current = false;
      target =
        initialFocusValue === undefined ? undefined : optionRefs.current.get(initialFocusValue);
    } else if (event.target === event.currentTarget) {
      const enabled = options.filter((option) => !option.disabled);
      if (movedBackwards(event.currentTarget, event.relatedTarget)) {
        const last = enabled.at(-1);
        target = closeRef.current ?? (last && optionRefs.current.get(last.value));
      } else {
        const first = enabled[0];
        target = first && optionRefs.current.get(first.value);
      }
    }
    if (target && event.target !== target) {
      const node = target;
      void Promise.resolve().then(() => node.focus());
    }
  };

  // Scrolls the initial option just into view once both the scroll area and
  // that option have laid out, once per opening, so a later layout does not
  // undo the user's scrolling. Its offset never passes the end of the list,
  // nor the start of the option, for a row taller than the scroll area. The
  // padding around the row stays in view too, with room for its focus ring.
  const scrollInitialOptionIntoView = () => {
    const row = initialRow.current;
    const viewport = scrollViewportHeight.current;
    if (!initialScrollPending.current || row === null || viewport <= 0) {
      return;
    }
    initialScrollPending.current = false;
    const padding = theme.spacing.xs;
    const offset = Math.min(row.y - padding, row.y + row.height + padding - viewport);
    if (offset > 0) {
      scrollRef.current?.scrollTo({ y: offset, animated: false });
    }
  };

  const handleScrollLayout = (event: LayoutChangeEvent) => {
    scrollViewportHeight.current = event.nativeEvent.layout.height;
    scrollInitialOptionIntoView();
  };

  const handleInitialRowLayout = (event: LayoutChangeEvent) => {
    const { y, height } = event.nativeEvent.layout;
    initialRow.current = { y, height };
    scrollInitialOptionIntoView();
  };

  const handleSelect = (option: SelectOption) => {
    if (disabled || option.disabled) {
      return;
    }
    onValueChange?.(option.value);
    setOpen(false);
  };

  // The panel sits `xs` from the trigger and keeps `sm` from the window edge,
  // as React and Web Components offset it and pad their size middleware. It
  // opens below unless the list does not fit there and there is more room
  // above, and it is capped at the space on that side (GHD-121). The list's
  // height is the measured scroll content, the options and the panel's
  // padding; until it lays out, an estimate, in which every option renders a
  // row, disabled or not.
  // The options' height does not depend on the cap, so measuring them cannot
  // flip the side back. Above the trigger, the panel ends `gap` above it.
  const gap = theme.spacing.xs;
  const spaceBelow = windowHeight - (anchor.top + anchor.height) - gap - theme.spacing.sm;
  const spaceAbove = anchor.top - gap - theme.spacing.sm;
  const listHeight =
    contentHeight > 0
      ? contentHeight
      : options.length * ESTIMATED_ROW_HEIGHT + 2 * theme.spacing.xs;
  const openAbove = listHeight > spaceBelow && spaceAbove > spaceBelow;
  const maxPanelHeight = Math.max(0, openAbove ? spaceAbove : spaceBelow);
  const panelHeight = Math.min(listHeight, maxPanelHeight);
  const panelTop = openAbove ? anchor.top - gap - panelHeight : anchor.top + anchor.height + gap;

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
            color={
              disabled
                ? theme.colors.selectTriggerTextDisabled
                : theme.colors.selectTriggerTextDefault
            }
          />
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
          style={{
            position: 'absolute',
            top: panelTop,
            left: anchor.left,
            width: anchor.width,
            maxHeight: maxPanelHeight,
          }}
          backgroundColor="bgSurface"
          borderRadius="md"
          {...(listboxOnScrollArea ? {} : listboxProps)}
        >
          <SketchBackground
            drawable={panelDrawable}
            size={panelSize}
            strokeColor={theme.colors.selectPanelStroke}
            strokeWidth={theme.borderWidths.default}
            shadowColor={theme.colors.borderSubtle}
          />
          <FocusableScrollView
            {...(listboxOnScrollArea ? listboxProps : {})}
            ref={scrollRef}
            onLayout={handleScrollLayout}
            onContentSizeChange={(_width, height) => setContentHeight(height)}
            onFocus={handlePanelFocus}
            // A tap on an option selects it even while the keyboard is up, as
            // in Combobox and Command, instead of only dismissing the keyboard.
            keyboardShouldPersistTaps="handled"
            // The panel's padding is inside the scroll area, as in React: the
            // area clips what overflows it, and the options' focus ring needs
            // room.
            contentContainerStyle={{ padding: theme.spacing.xs }}
          >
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
                  onLayout={option.value === initialFocusValue ? handleInitialRowLayout : undefined}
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
          </FocusableScrollView>
          {/* Touch screen readers have no Escape key (GHD-120). */}
          <PanelCloseButton buttonRef={closeRef} label="Close" onPress={() => setOpen(false)} />
        </Box>
      </Modal>
    </Box>
  );
}
