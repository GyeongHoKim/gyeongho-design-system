import { useTheme } from '@shopify/restyle';
import { type ReactNode, useEffect, useRef } from 'react';
import { Pressable, type View } from 'react-native';
import { AnchoredOverlayModal, anchoredPanelPosition, useAnchor } from '../anchoredOverlay.js';
import { useControllableState } from '../controllable.js';
import { panelDialogProps } from '../overlay.js';
import { PanelCloseButton } from '../panelClose.js';
import { SketchBackground } from '../sketch/SketchBackground.js';
import { useSketch } from '../sketch/useSketch.js';
import { Box } from '../theme/primitives.js';
import type { Theme } from '../theme/theme.js';

/** Props for {@link Popover}. */
export interface PopoverProps {
  /** The pressable trigger content. */
  trigger: ReactNode;
  /** Panel content shown when open. */
  children: ReactNode;
  /** Accessible label for the trigger. */
  triggerLabel: string;
  /** Controlled open state. */
  open?: boolean;
  /** Fires with the next open state. */
  onOpenChange?: (open: boolean) => void;
  /** Disables the trigger. */
  disabled?: boolean;
  /**
   * On the web, end the panel with a Close button for touch screen readers,
   * which have no Escape key; it is out of sight until it takes the focus.
   * Defaults to `true`. Set `false` when the content has its own control that
   * closes the panel. iOS and Android have none: the scrim is the Close button.
   */
  closeButton?: boolean;
  /** Test handle for queries. */
  testID?: string;
}

/**
 * A hand-drawn popover: a floating panel anchored beneath a trigger. React
 * Native has no DOM overlay, so the panel is presented in a `Modal` (the same
 * portal pattern used by `Menu`/`Select`) positioned with `measureInWindow`.
 */
export function Popover({
  trigger,
  children,
  triggerLabel,
  open: controlledOpen,
  onOpenChange,
  disabled = false,
  closeButton = true,
  testID,
}: PopoverProps) {
  const theme = useTheme<Theme>();
  const [open, setOpen] = useControllableState({
    value: controlledOpen,
    defaultValue: false,
    onChange: onOpenChange,
  });
  const { anchor, measure } = useAnchor();
  const triggerRef = useRef<View>(null);

  // A parent can open a controlled popover without a press, so measuring in
  // the press handler would leave its panel at the top left of the window.
  useEffect(() => {
    if (open) {
      measure(triggerRef.current);
    }
  }, [open, measure]);

  const { onLayout, size, drawable } = useSketch({
    inset: theme.borderWidths.default,
    roughness: theme.popoverSketch.roughness,
    bowing: theme.popoverSketch.bowing,
    radius: theme.borderRadii.md,
  });

  const handleOpen = () => {
    if (disabled) {
      return;
    }
    setOpen(true);
  };

  return (
    <>
      <Pressable
        ref={triggerRef}
        onPress={handleOpen}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={triggerLabel}
        accessibilityState={{ expanded: open, disabled }}
        aria-expanded={open}
        aria-haspopup="dialog"
        testID={testID}
        style={{ alignSelf: 'flex-start' }}
      >
        {trigger}
      </Pressable>
      <AnchoredOverlayModal
        visible={open}
        label={triggerLabel}
        onClose={() => setOpen(false)}
        scrimLabel="Close popover"
        testID={testID}
      >
        <Box
          onLayout={onLayout}
          {...panelDialogProps(triggerLabel, { modal: false })}
          backgroundColor="popoverBg"
          paddingHorizontal="md"
          paddingVertical="sm"
          borderRadius="md"
          style={{
            ...anchoredPanelPosition(anchor, theme.spacing.xs),
            minWidth: Math.max(anchor?.width ?? 0, theme.overlayMinWidths.popover),
          }}
        >
          <SketchBackground
            drawable={drawable}
            size={size}
            strokeColor={theme.colors.popoverStroke}
            strokeWidth={theme.borderWidths.default}
            shadowColor={theme.colors.borderSubtle}
          />
          {children}
          {closeButton && <PanelCloseButton label="Close popover" onPress={() => setOpen(false)} />}
        </Box>
      </AnchoredOverlayModal>
    </>
  );
}
