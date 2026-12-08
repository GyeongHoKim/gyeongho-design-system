import { useTheme } from '@shopify/restyle';
import { type ReactNode, useRef, useState } from 'react';
import { Pressable, StyleSheet, type View } from 'react-native';
import { panelDialogProps } from '../overlay.js';
import { PanelCloseButton } from '../panelClose.js';
import { panelScrimProps } from '../scrim.js';
import { SketchBackground } from '../sketch/SketchBackground.js';
import { useSketch } from '../sketch/useSketch.js';
import { Box, PortalModal as Modal } from '../theme/primitives.js';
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

interface Anchor {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * A hand-drawn popover: a floating panel anchored beneath a trigger. React
 * Native has no DOM overlay, so the panel is presented in a `Modal` (the same
 * portal pattern used by `Menu`/`Select`) positioned with `measureInWindow`.
 * The sketchy panel and all colours come from `@ghds/tokens` (`comp.popover.*`)
 * via the Restyle theme.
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
  const [internalOpen, setInternalOpen] = useState(false);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const triggerRef = useRef<View>(null);

  const open = controlledOpen ?? internalOpen;

  const { onLayout, size, drawable } = useSketch({
    inset: theme.borderWidths.default,
    roughness: theme.popoverSketch.roughness,
    bowing: theme.popoverSketch.bowing,
    radius: theme.borderRadii.md,
  });

  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) {
      setInternalOpen(next);
    }
    onOpenChange?.(next);
  };

  const handleOpen = () => {
    if (disabled) {
      return;
    }
    setOpen(true);
    triggerRef.current?.measureInWindow((x, y, width, height) => {
      setAnchor({ x, y, width, height });
    });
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
      <Modal
        visible={open}
        // react-native-web gives the overlay `role="dialog"`; name it (GHD-117).
        accessibilityLabel={triggerLabel}
        transparent
        // No fade: while one runs, react-native-web leaves the overlay's `aria-modal`
        // without a role. React and Web Components do not fade either (GHD-117).
        animationType="none"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setOpen(false)}
          {...panelScrimProps('Close popover')}
          testID={testID ? `${testID}-scrim` : undefined}
        />
        {open && (
          <Box
            onLayout={onLayout}
            {...panelDialogProps(triggerLabel, { modal: false })}
            backgroundColor="popoverBg"
            paddingHorizontal="md"
            paddingVertical="sm"
            borderRadius="md"
            style={{
              position: 'absolute',
              top: (anchor ? anchor.y + anchor.height : 0) + theme.spacing.xs,
              left: anchor?.x ?? 0,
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
            {/* Touch screen readers have no Escape key (GHD-120). */}
            {closeButton && (
              <PanelCloseButton label="Close popover" onPress={() => setOpen(false)} />
            )}
          </Box>
        )}
      </Modal>
    </>
  );
}
