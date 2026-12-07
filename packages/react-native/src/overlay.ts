import { Platform } from 'react-native';

/** The props {@link panelDialogProps} returns. */
export interface PanelDialogProps {
  role?: 'dialog';
  accessibilityLabel?: string;
  'aria-modal'?: boolean;
  accessibilityViewIsModal?: boolean;
}

/**
 * Dialog props for the panel a component shows in a `Modal` (GHD-117).
 *
 * On the web, react-native-web renders the Modal overlay itself as a `dialog`,
 * named with the Modal's `accessibilityLabel`. The panel inside it is not a
 * dialog too: two nested dialogs with the same name are announced twice, and
 * `getByRole('dialog', { name })` finds both.
 *
 * iOS and Android keep the panel a dialog named `label`. A `modal` panel also
 * keeps `accessibilityViewIsModal`, so VoiceOver ignores the content behind it.
 *
 * @param label  The panel's accessible name.
 * @param options.modal  Whether the panel is modal (a dialog, not a popover).
 */
export function panelDialogProps(
  label: string | undefined,
  { modal }: { modal: boolean },
): PanelDialogProps {
  if (Platform.OS === 'web') {
    return {};
  }
  return modal
    ? {
        role: 'dialog',
        'aria-modal': true,
        accessibilityViewIsModal: true,
        accessibilityLabel: label,
      }
    : { role: 'dialog', accessibilityLabel: label };
}

/** The props {@link disabledItemFocusProps} returns: none, or no `tabindex`. */
export type DisabledItemFocusProps = Readonly<Record<never, never>>;

/**
 * Props that take a disabled item in a `Modal` panel out of focus on the web
 * (GHD-119, GHD-117).
 *
 * react-native-web gives a disabled Pressable `tabindex="-1"`, and its Modal
 * focus trap focuses any element whose `focus()` succeeds, so a disabled item
 * got the focus when the panel opened, if it came first, or when Tab wrapped
 * onto it. react-native-web leaves out `tabindex` for a value other than 0 or
 * -1, so this passes `null`. The item stays `aria-disabled`. iOS and Android
 * already skip a disabled item.
 *
 * @param disabled  Whether the item is disabled.
 */
export function disabledItemFocusProps(disabled = false): DisabledItemFocusProps {
  if (Platform.OS === 'web' && disabled) {
    return { tabIndex: null } as unknown as DisabledItemFocusProps;
  }
  return {};
}
