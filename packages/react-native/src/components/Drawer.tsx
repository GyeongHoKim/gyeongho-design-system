import { useTheme } from '@shopify/restyle';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { panelDialogProps } from '../overlay.js';
import { PanelCloseButton } from '../panelClose.js';
import { PanelName } from '../panelName.js';
import { panelScrimProps } from '../scrim.js';
import { SketchBackground } from '../sketch/SketchBackground.js';
import { useSketch } from '../sketch/useSketch.js';
import { Box, PortalModal as RNModal, Text } from '../theme/primitives.js';
import type { Theme } from '../theme/theme.js';

/** Props for {@link Drawer}. */
export interface DrawerProps {
  /** Whether the drawer is shown. */
  open: boolean;
  /** Called on scrim tap or hardware back. */
  onClose: () => void;
  /** Accessible title, rendered as a heading. */
  title?: string;
  /** Accessible name for a drawer without a `title`. A `title` wins, as it is what people see. */
  accessibilityLabel?: string;
  /** Drawer content. */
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

/**
 * A hand-drawn drawer: a bottom sheet anchored to the bottom edge with a grab
 * handle. Built on React Native's `Modal` — the touch-native counterpart to a
 * desktop dialog. Like the React and Web Components drawers it appears without
 * an animation. Colours and sketch parameters come from `@ghds/tokens`
 * (`comp.drawer.*`) via the Restyle theme.
 */
export function Drawer({
  open,
  onClose,
  title,
  accessibilityLabel,
  children,
  closeButton = true,
  testID,
}: DrawerProps) {
  const theme = useTheme<Theme>();
  const name = title || accessibilityLabel;
  const { onLayout, size, drawable } = useSketch({
    inset: theme.borderWidths.default,
    roughness: theme.drawerSketch.roughness,
    bowing: theme.drawerSketch.bowing,
  });

  return (
    <RNModal
      visible={open}
      // react-native-web gives the overlay `role="dialog"`; name it (GHD-117).
      accessibilityLabel={name}
      transparent
      // No slide: while it runs, react-native-web leaves the overlay's
      // `aria-modal` without a role. The React and Web Components drawers do not
      // animate either (GHD-117).
      animationType="none"
      onRequestClose={onClose}
      testID={testID}
    >
      <Box flex={1} justifyContent="flex-end">
        <Pressable
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: theme.colors.drawerScrim, opacity: theme.modalScrimOpacity },
          ]}
          onPress={onClose}
          {...panelScrimProps()}
          testID={testID ? `${testID}-scrim` : undefined}
        />
        <Box
          onLayout={onLayout}
          {...panelDialogProps(name, { modal: true })}
          backgroundColor="drawerBg"
          padding="lg"
          style={{ maxHeight: '80%' }}
        >
          <SketchBackground
            drawable={drawable}
            size={size}
            strokeColor={theme.colors.drawerStroke}
            strokeWidth={theme.borderWidths.default}
          />
          {/* Grab handle. */}
          <Box
            alignSelf="center"
            marginBottom="md"
            borderRadius="pill"
            style={{
              width: theme.spacing.xl,
              height: theme.spacing.xs,
              backgroundColor: theme.colors.drawerStroke,
            }}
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
      </Box>
    </RNModal>
  );
}
