import { useTheme } from '@shopify/restyle';
import { Pressable } from 'react-native';
import { disabledItemFocusProps } from './overlay.js';
import { PanelCloseButton } from './panelClose.js';
import { Box, Text } from './theme/primitives.js';
import type { Theme } from './theme/theme.js';

/** The fields {@link MenuItemList} reads from an item. */
export interface MenuListItem {
  value: string;
  label: string;
  disabled?: boolean;
}

/** Props for {@link MenuItemList}. */
export interface MenuItemListProps<Item extends MenuListItem> {
  /** The menu's accessible name. */
  label: string;
  items: readonly Item[];
  /** Called with the value of the item pressed, unless it is disabled. */
  onSelect?: (value: string) => void;
  /** Closes the panel, after a selection or from the Close button. */
  onClose: () => void;
  /** The theme colour of an item's text. */
  itemColor: (item: Item) => keyof Theme['colors'];
}

/**
 * The items of a menu panel, followed by the panel's Close button. The button
 * comes after the menu, not inside it, because a menu contains only its items
 * (GHD-120).
 */
export function MenuItemList<Item extends MenuListItem>({
  label,
  items,
  onSelect,
  onClose,
  itemColor,
}: MenuItemListProps<Item>) {
  const theme = useTheme<Theme>();

  const select = (item: Item) => {
    if (item.disabled) {
      return;
    }
    onSelect?.(item.value);
    onClose();
  };

  return (
    <>
      <Box role="menu" accessibilityLabel={label}>
        {items.map((item) => (
          <Pressable
            key={item.value}
            onPress={() => select(item)}
            disabled={item.disabled}
            accessibilityRole="menuitem"
            accessibilityState={{ disabled: item.disabled }}
            {...disabledItemFocusProps(item.disabled)}
            style={{
              paddingHorizontal: theme.spacing.sm,
              paddingVertical: theme.spacing.xs,
              borderRadius: theme.borderRadii.sm,
            }}
          >
            <Text variant="body" color={itemColor(item)}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </Box>
      <PanelCloseButton label="Close menu" onPress={onClose} />
    </>
  );
}
