import { useTheme } from '@shopify/restyle';
import { type ReactNode, useRef, useState } from 'react';
import { Pressable, type View } from 'react-native';
import { AnchoredOverlayModal, anchoredPanelPosition, useAnchor } from '../anchoredOverlay.js';
import { panelDialogProps } from '../overlay.js';
import { PanelCloseButton } from '../panelClose.js';
import { SketchBackground } from '../sketch/SketchBackground.js';
import { useSketch } from '../sketch/useSketch.js';
import { Box } from '../theme/primitives.js';
import type { Theme } from '../theme/theme.js';

/** Props for {@link HoverCard}. */
export interface HoverCardProps {
  /** The trigger content. */
  trigger: ReactNode;
  /** Card content shown when opened. */
  children: ReactNode;
  /** Accessible label for the trigger. */
  triggerLabel: string;
  /** Test handle for queries. */
  testID?: string;
}

/**
 * A hand-drawn hover card. React Native (and touch in general) has no hover, so
 * — unlike the web build that opens on pointer-enter — this adaptation opens on
 * **long-press** and closes on tap-outside. It is otherwise a floating card
 * anchored to the trigger via the `Modal` portal pattern. Colours come from
 * `@ghds/tokens` (`comp.hoverCard.*`) via the Restyle theme.
 */
export function HoverCard({ trigger, children, triggerLabel, testID }: HoverCardProps) {
  const theme = useTheme<Theme>();
  const [open, setOpen] = useState(false);
  const { anchor, measure } = useAnchor();
  const triggerRef = useRef<View>(null);

  const { onLayout, size, drawable } = useSketch({
    inset: theme.borderWidths.default,
    roughness: theme.hoverCardSketch.roughness,
    bowing: theme.hoverCardSketch.bowing,
    radius: theme.borderRadii.md,
  });

  const handleOpen = () => {
    setOpen(true);
    measure(triggerRef.current);
  };

  return (
    <>
      <Pressable
        ref={triggerRef}
        onLongPress={handleOpen}
        delayLongPress={250}
        accessibilityRole="button"
        accessibilityLabel={triggerLabel}
        accessibilityHint="Long-press to preview"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        testID={testID}
        style={{ alignSelf: 'flex-start' }}
      >
        {trigger}
      </Pressable>
      <AnchoredOverlayModal
        visible={open}
        label={triggerLabel}
        onClose={() => setOpen(false)}
        scrimLabel="Close preview"
        testID={testID}
      >
        <Box
          onLayout={onLayout}
          {...panelDialogProps(triggerLabel, { modal: false })}
          backgroundColor="hoverCardBg"
          paddingHorizontal="md"
          paddingVertical="sm"
          borderRadius="md"
          style={{
            ...anchoredPanelPosition(anchor, theme.spacing.xs),
            minWidth: Math.max(anchor?.width ?? 0, theme.overlayMinWidths.hoverCard),
            maxWidth: theme.spacing['2xl'] * 6,
          }}
        >
          <SketchBackground
            drawable={drawable}
            size={size}
            strokeColor={theme.colors.hoverCardStroke}
            strokeWidth={theme.borderWidths.default}
            shadowColor={theme.colors.borderSubtle}
          />
          {children}
          <PanelCloseButton label="Close preview" onPress={() => setOpen(false)} />
        </Box>
      </AnchoredOverlayModal>
    </>
  );
}
