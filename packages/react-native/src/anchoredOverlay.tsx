import { type ReactNode, useCallback, useState } from 'react';
import { Pressable, StyleSheet, type View, type ViewStyle } from 'react-native';
import { panelScrimProps } from './scrim.js';
import { PortalModal } from './theme/primitives.js';

/** A trigger's box in window coordinates, as `measureInWindow` reports it. */
export interface Anchor {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** What {@link useAnchor} returns. */
export interface AnchorState {
  /** The last measured trigger box; null until the first measurement arrives. */
  anchor: Anchor | null;
  /** Measures `view` and stores its box in `anchor`. */
  measure: (view: View | null | undefined) => void;
}

/**
 * The window box of the trigger a floating panel opens under.
 *
 * Open the panel first and call `measure` with the trigger in the same
 * handler. `measureInWindow` calls back asynchronously on some platforms, so
 * the panel shows at once and moves under the trigger when the box arrives,
 * instead of waiting on a callback that might never fire.
 */
export function useAnchor(): AnchorState {
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const measure = useCallback((view: View | null | undefined) => {
    view?.measureInWindow((x, y, width, height) => {
      setAnchor({ x, y, width, height });
    });
  }, []);
  return { anchor, measure };
}

/** The style {@link anchoredPanelPosition} returns. */
export type AnchoredPanelPosition = Required<Pick<ViewStyle, 'position' | 'top' | 'left'>>;

/**
 * Places a panel `gap` below `anchor`, aligned with its left edge. Before the
 * first measurement it sits at the top left of the window.
 */
export function anchoredPanelPosition(anchor: Anchor | null, gap: number): AnchoredPanelPosition {
  return {
    position: 'absolute',
    top: (anchor ? anchor.y + anchor.height : 0) + gap,
    left: anchor?.x ?? 0,
  };
}

/** Props for {@link AnchoredOverlayModal}. */
export interface AnchoredOverlayModalProps {
  visible: boolean;
  /** Names the overlay, which react-native-web renders as the dialog. */
  label: string | undefined;
  /** Called from the scrim and from the platform's back action. */
  onClose: () => void;
  /** The scrim's accessible name on iOS and Android, where it is the Close button. */
  scrimLabel?: string;
  /** The owning component's testID; the scrim gets `${testID}-scrim`. */
  testID?: string;
  /** The panel, rendered only while `visible`. */
  children: ReactNode;
}

/**
 * The `Modal` and scrim behind a panel anchored to a trigger. The scrim is a
 * sibling behind the panel, not a wrapper around it, so it is not a focusable,
 * labelled element around the panel's controls (GHD-117).
 */
export function AnchoredOverlayModal({
  visible,
  label,
  onClose,
  scrimLabel,
  testID,
  children,
}: AnchoredOverlayModalProps) {
  return (
    <PortalModal visible={visible} accessibilityLabel={label} onRequestClose={onClose}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        {...panelScrimProps(scrimLabel)}
        testID={testID ? `${testID}-scrim` : undefined}
      />
      {visible && children}
    </PortalModal>
  );
}
