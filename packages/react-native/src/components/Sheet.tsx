import { useTheme } from '@shopify/restyle';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, type ViewStyle } from 'react-native';
import { panelDialogProps } from '../overlay.js';
import { PanelCloseButton } from '../panelClose.js';
import { PanelName } from '../panelName.js';
import { panelScrimProps } from '../scrim.js';
import { SketchBackground } from '../sketch/SketchBackground.js';
import { useSketch } from '../sketch/useSketch.js';
import { Box, PortalModal as RNModal, Text } from '../theme/primitives.js';
import type { Theme } from '../theme/theme.js';

/** Which edge a {@link Sheet} is anchored to. */
export type SheetSide = 'left' | 'right' | 'top' | 'bottom';

/** Props for {@link Sheet}. */
export interface SheetProps {
  /** Whether the sheet is shown. */
  open: boolean;
  /** Called on scrim tap or hardware back. */
  onClose: () => void;
  /** Edge to anchor to. Defaults to `'right'`. */
  side?: SheetSide;
  /** Accessible title, rendered as a heading. */
  title?: string;
  /** Accessible name for a sheet without a `title`. A `title` wins, as it is what people see. */
  accessibilityLabel?: string;
  /** Sheet content. */
  children?: ReactNode;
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

function panelLayout(side: SheetSide): ViewStyle {
  switch (side) {
    case 'left':
      return { position: 'absolute', top: 0, bottom: 0, left: 0, width: '82%' };
    case 'right':
      return { position: 'absolute', top: 0, bottom: 0, right: 0, width: '82%' };
    case 'top':
      return { position: 'absolute', top: 0, left: 0, right: 0, maxHeight: '60%' };
    default:
      return { position: 'absolute', bottom: 0, left: 0, right: 0, maxHeight: '60%' };
  }
}

/**
 * A hand-drawn sheet: an edge-anchored side panel. Built on React Native's
 * `Modal` overlay (the same pattern as `Modal`/`AlertDialog`); the panel is
 * pinned to the chosen `side` and the scrim closes it. Colours and sketch
 * parameters come from `@ghds/tokens` (`comp.sheet.*`) via the Restyle theme.
 */
export function Sheet({
  open,
  onClose,
  side = 'right',
  title,
  accessibilityLabel,
  children,
  closeButton = true,
  testID,
}: SheetProps) {
  const theme = useTheme<Theme>();
  const name = title || accessibilityLabel;
  const { onLayout, size, drawable } = useSketch({
    inset: theme.borderWidths.default,
    roughness: theme.sheetSketch.roughness,
    bowing: theme.sheetSketch.bowing,
  });

  return (
    <RNModal
      visible={open}
      // react-native-web gives the overlay `role="dialog"`; name it (GHD-117).
      accessibilityLabel={name}
      transparent
      // No fade: while one runs, react-native-web leaves the overlay's `aria-modal`
      // without a role. React and Web Components do not fade either (GHD-117).
      animationType="none"
      onRequestClose={onClose}
      testID={testID}
    >
      <Pressable
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: theme.colors.sheetScrim, opacity: theme.modalScrimOpacity },
        ]}
        onPress={onClose}
        {...panelScrimProps()}
        testID={testID ? `${testID}-scrim` : undefined}
      />
      <Box
        onLayout={onLayout}
        {...panelDialogProps(name, { modal: true })}
        backgroundColor="sheetBg"
        padding="lg"
        style={panelLayout(side)}
      >
        <SketchBackground
          drawable={drawable}
          size={size}
          strokeColor={theme.colors.sheetStroke}
          strokeWidth={theme.borderWidths.default}
        />
        <PanelName title={title} label={accessibilityLabel} />
        {title !== undefined && (
          <Text variant="title" color="textPrimary" marginBottom="md">
            {title}
          </Text>
        )}
        {typeof children === 'string' ? (
          <Text variant="body" color="textSecondary">
            {children}
          </Text>
        ) : (
          children
        )}
        {/* Touch screen readers have no Escape key (GHD-120). */}
        {closeButton && <PanelCloseButton label="Close" onPress={onClose} />}
      </Box>
    </RNModal>
  );
}
