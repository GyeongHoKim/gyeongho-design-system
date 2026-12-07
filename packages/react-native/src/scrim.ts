import { Platform } from 'react-native';

/** The accessibility props {@link panelScrimProps} returns. */
export interface PanelScrimProps {
  accessibilityRole: 'button' | 'none';
  accessibilityLabel?: string;
}

/**
 * Props for the full-viewport scrim behind a panel or dialog shown in a
 * `Modal`, which closes it when pressed (GHD-119, GHD-117).
 *
 * On the web the scrim takes no focus at all. react-native-web's Modal focus
 * trap focuses the first element whose `focus()` succeeds, which includes one
 * with `tabindex="-1"`, so a focusable scrim got the focus when the panel
 * opened and when Tab wrapped around it, and its outline surrounded the whole
 * screen. react-native-web's Pressable leaves out `tabindex` only for a
 * `tabIndex` other than 0 or -1, so this passes `null`. Escape closes the
 * panel, as in React and Web Components.
 *
 * iOS and Android have no Escape key, so there the scrim is a button named
 * `label` that screen reader users can activate. It keeps its default
 * focusability: React Native turns `tabIndex={-1}` into `focusable={false}`,
 * which removes the click listener Android uses to activate it.
 */
export function panelScrimProps(label = 'Close'): PanelScrimProps {
  if (Platform.OS === 'web') {
    return { accessibilityRole: 'none', tabIndex: null } as unknown as PanelScrimProps;
  }
  return { accessibilityRole: 'button', accessibilityLabel: label };
}
