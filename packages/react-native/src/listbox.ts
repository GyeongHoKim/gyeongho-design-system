import { Platform } from 'react-native';

/** The accessibility props {@link listboxRoleProps} returns. */
export interface ListboxRoleProps {
  id: string;
  accessibilityRole?: 'menu';
}

/** The accessibility props {@link optionRoleProps} returns. */
export interface OptionRoleProps {
  accessibilityRole?: 'menuitem';
}

/**
 * Role props for the options panel of Select and Combobox. On the web it is a
 * `role="listbox"`, like React and Web Components (GHD-113).
 *
 * React Native's `Role` type has no `listbox`, and iOS and Android reject an
 * unknown role, but react-native-web forwards `role` to the DOM unchanged.
 * Native keeps the `menu` role, which Android announces; iOS has no trait for
 * either role.
 *
 * @param id  The listbox id, which the trigger's `aria-controls` points at.
 */
export function listboxRoleProps(id: string): ListboxRoleProps {
  if (Platform.OS === 'web') {
    return { role: 'listbox', id } as unknown as ListboxRoleProps;
  }
  return { accessibilityRole: 'menu', id };
}

/**
 * Role props for an option in the {@link listboxRoleProps} panel: `option` on
 * the web, where `aria-selected` is allowed on it. Native keeps `menuitem`,
 * because Android maps no native role for `option` and TalkBack would stop
 * announcing a role, while iOS gives both the same traits.
 *
 * A disabled web option also takes no focus (GHD-119). react-native-web gives
 * a disabled Pressable `tabindex="-1"`, and its Modal focus trap focuses any
 * element whose `focus()` succeeds, so Tab could wrap onto a disabled option.
 * react-native-web leaves out `tabindex` for a value other than 0 or -1, so
 * this passes `null`. The option stays `aria-disabled`.
 *
 * @param disabled  Whether the option is disabled.
 */
export function optionRoleProps(disabled = false): OptionRoleProps {
  if (Platform.OS === 'web') {
    return (disabled
      ? { role: 'option', tabIndex: null }
      : { role: 'option' }) as unknown as OptionRoleProps;
  }
  return { accessibilityRole: 'menuitem' };
}

/**
 * `aria-controls` for an expanded Select or Combobox trigger. ARIA requires it
 * on an expanded `combobox`. React Native's types have no `aria-controls`, but
 * react-native-web forwards it, so only the web target gets it.
 *
 * @param listboxId  The id given to {@link listboxRoleProps}.
 * @param expanded   Whether the panel is open.
 */
export function comboboxControlsProps(listboxId: string, expanded: boolean): object {
  if (Platform.OS === 'web' && expanded) {
    return { 'aria-controls': listboxId };
  }
  return {};
}
