import { Platform } from 'react-native';

/** The accessibility props {@link listboxRoleProps} returns. */
export interface ListboxRoleProps {
  id: string;
  accessibilityRole?: 'list';
}

/**
 * Role props for the options panel of Select and Combobox, which React and Web
 * Components expose as `role="listbox"` (GHD-113).
 *
 * React Native's `Role` type has no `listbox`, and iOS and Android reject an
 * unknown role. react-native-web forwards `role` to the DOM unchanged, so the
 * web target gets `role="listbox"` and native gets the closest native role,
 * `list`. The options inside use `role="option"`, which React Native supports.
 *
 * @param id  The listbox id, which the trigger's `aria-controls` points at.
 */
export function listboxRoleProps(id: string): ListboxRoleProps {
  if (Platform.OS === 'web') {
    return { role: 'listbox', id } as unknown as ListboxRoleProps;
  }
  return { accessibilityRole: 'list', id };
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
