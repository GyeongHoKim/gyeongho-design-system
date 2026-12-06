import { Platform } from 'react-native';

/** The accessibility props {@link panelScrimProps} returns. */
export interface PanelScrimProps {
  accessibilityRole: 'button' | 'none';
  accessibilityLabel?: string;
}

/**
 * Props for the full-viewport scrim behind the Select and Combobox panels,
 * which closes the panel when pressed (GHD-119).
 *
 * On the web the scrim takes no focus at all. react-native-web's Modal focus
 * trap focuses the first element whose `focus()` succeeds, which includes one
 * with `tabindex="-1"`, so a focusable scrim got the focus when the panel
 * opened and when Tab wrapped around it, and its outline surrounded the whole
 * screen. react-native-web's Pressable leaves out `tabindex` only for a
 * `tabIndex` other than 0 or -1, so this passes `null`. Escape closes the
 * panel, as in the React and Web Components Select and Combobox.
 *
 * iOS and Android have no Escape key, so there the scrim is a "Close" button
 * that screen reader users can activate. It keeps its default focusability:
 * React Native turns `tabIndex={-1}` into `focusable={false}`, which removes
 * the click listener Android uses to activate it.
 */
export function panelScrimProps(): PanelScrimProps {
  if (Platform.OS === 'web') {
    return { accessibilityRole: 'none', tabIndex: null } as unknown as PanelScrimProps;
  }
  return { accessibilityRole: 'button', accessibilityLabel: 'Close' };
}
