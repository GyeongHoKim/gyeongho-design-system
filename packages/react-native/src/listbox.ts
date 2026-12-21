import { Platform } from 'react-native';
import { disabledItemFocusProps } from './overlay.js';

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
 * A disabled web option also takes no focus (GHD-119); see
 * {@link disabledItemFocusProps}.
 *
 * @param disabled  Whether the option is disabled.
 */
export function optionRoleProps(disabled = false): OptionRoleProps {
  if (Platform.OS === 'web') {
    return { role: 'option', ...disabledItemFocusProps(disabled) } as OptionRoleProps;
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

/** Where the trigger is and how much room the panel has, for {@link placeListPanel}. */
export interface ListPanelSpace {
  /** The trigger's top, in window coordinates. */
  anchorTop: number;
  anchorHeight: number;
  windowHeight: number;
  /** The height the options need, or an estimate until they lay out. */
  listHeight: number;
  /** The space between the trigger and the panel. */
  gap: number;
  /** The space the panel keeps from the window's top and bottom. */
  edge: number;
}

/** The result of {@link placeListPanel}. */
export interface ListPanelPlacement {
  top: number;
  maxHeight: number;
  openAbove: boolean;
}

/**
 * Places an options panel next to its trigger, as the React and Web Components
 * panels do with their offset and size middleware (GHD-121). The panel opens
 * below unless the list does not fit there and there is more room above, and
 * its height is capped at the space on that side. Above the trigger, the panel
 * ends `gap` above it.
 */
export function placeListPanel({
  anchorTop,
  anchorHeight,
  windowHeight,
  listHeight,
  gap,
  edge,
}: ListPanelSpace): ListPanelPlacement {
  const spaceBelow = windowHeight - (anchorTop + anchorHeight) - gap - edge;
  const spaceAbove = anchorTop - gap - edge;
  const openAbove = listHeight > spaceBelow && spaceAbove > spaceBelow;
  const maxHeight = Math.max(0, openAbove ? spaceAbove : spaceBelow);
  const top = openAbove
    ? anchorTop - gap - Math.min(listHeight, maxHeight)
    : anchorTop + anchorHeight + gap;
  return { top, maxHeight, openAbove };
}
