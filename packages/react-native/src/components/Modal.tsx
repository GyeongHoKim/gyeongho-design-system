import { useTheme } from '@shopify/restyle';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { panelDialogProps } from '../overlay.js';
import { PanelCloseButton } from '../panelClose.js';
import { PanelName } from '../panelName.js';
import { panelScrimProps } from '../scrim.js';
import { SketchBackground } from '../sketch/SketchBackground.js';
import { useSketch } from '../sketch/useSketch.js';
import { Box, PortalModal as RNModal, Text } from '../theme/primitives.js';
import type { Theme } from '../theme/theme.js';

/** Props for {@link Modal}. */
export interface ModalProps {
  /** Whether the dialog is shown. */
  open: boolean;
  /** Called when the user requests to close (scrim tap, hardware back). */
  onClose: () => void;
  /** Accessible title, rendered as a heading. */
  title?: string;
  /** Accessible name for a dialog without a `title`. A `title` wins, as it is what people see. */
  accessibilityLabel?: string;
  /** Dialog body. */
  children?: ReactNode;
  /** Close when the scrim is tapped. Defaults to `true`. */
  closeOnScrimClick?: boolean;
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
 * A hand-drawn modal dialog. Built on React Native's `Modal` (which owns focus
 * containment, the hardware back button, and the top layer); the scrim and the
 * sketchy panel (`@ghds/sketch-core`) are token-driven (`comp.modal.*`). Exposed
 * as `role="dialog"` with `aria-modal`. Colours come from the Restyle theme.
 */
export function Modal({
  open,
  onClose,
  title,
  accessibilityLabel,
  children,
  closeOnScrimClick = true,
  closeButton = true,
  testID,
}: ModalProps) {
  const theme = useTheme<Theme>();
  const name = title || accessibilityLabel;
  const { onLayout, size, drawable } = useSketch({
    inset: theme.borderWidths.default,
    roughness: theme.modalSketch.roughness,
    bowing: theme.modalSketch.bowing,
  });

  const scrimStyle = [
    StyleSheet.absoluteFill,
    { backgroundColor: theme.colors.modalScrimColor, opacity: theme.modalScrimOpacity },
  ];
  const scrimTestID = testID ? `${testID}-scrim` : undefined;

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
      <Box flex={1} alignItems="center" justifyContent="center" padding="lg">
        {/* Scrim as its own layer so its opacity does not fade the panel. When
            pressing it does not close, it is not a Pressable, so iOS and
            Android do not expose it as a button that does nothing. */}
        {closeOnScrimClick ? (
          <Pressable
            style={scrimStyle}
            onPress={onClose}
            {...panelScrimProps('Close dialog')}
            testID={scrimTestID}
          />
        ) : (
          <View style={scrimStyle} testID={scrimTestID} />
        )}
        <Box
          onLayout={onLayout}
          {...panelDialogProps(name, { modal: true })}
          backgroundColor="modalPanelBg"
          padding="lg"
          style={{ maxWidth: 512, width: '100%' }}
        >
          <SketchBackground
            drawable={drawable}
            size={size}
            strokeColor={theme.colors.modalPanelStroke}
            strokeWidth={theme.borderWidths.default}
          />
          <PanelName title={title} label={accessibilityLabel} />
          {title && (
            <Text variant="title" color="modalTextTitle" marginBottom="md">
              {title}
            </Text>
          )}
          {typeof children === 'string' ? (
            <Text variant="body" color="modalTextBody">
              {children}
            </Text>
          ) : (
            children
          )}
          {/* Touch screen readers have no Escape key (GHD-120). */}
          {closeButton && <PanelCloseButton label="Close dialog" onPress={onClose} />}
        </Box>
      </Box>
    </RNModal>
  );
}
