import { Platform } from 'react-native';
import { Box } from './theme/primitives.js';

/** Props for {@link PanelName}. */
export interface PanelNameProps {
  /** The panel's title, if it shows one. */
  title?: string;
  /** The panel's accessible name when it shows no title. */
  label?: string;
}

/**
 * The name of a panel without a title, for VoiceOver on iOS only (GHD-138).
 *
 * iOS reads the label of a View only when it is `accessible`, and the panel
 * cannot be: an `accessible` View is one element, which hides the controls in
 * it. So this puts the name on an element of its own, read where a title would
 * be. A title needs none, as its text is read. On the web the dialog carries
 * the name, and on Android the panel does, so this renders nothing there.
 *
 * Put it in the panel before the content. It is out of sight by its size and
 * not its opacity, as VoiceOver skips a view that is fully transparent.
 */
export function PanelName({ title, label }: PanelNameProps) {
  if (Platform.OS !== 'ios' || title || !label) {
    return null;
  }
  return (
    <Box
      accessible
      accessibilityLabel={label}
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: 0, width: 1, height: 1 }}
    />
  );
}
