import { useTheme } from '@shopify/restyle';
import { type ReactNode, useRef, useState } from 'react';
import { Pressable, type View } from 'react-native';
import { AnchoredOverlayModal, anchoredPanelPosition, useAnchor } from '../anchoredOverlay.js';
import { MenuItemList } from '../menuItemList.js';
import { SketchBackground } from '../sketch/SketchBackground.js';
import { useSketch } from '../sketch/useSketch.js';
import { Box } from '../theme/primitives.js';
import type { Theme } from '../theme/theme.js';

/** One context-menu action. */
export interface ContextMenuAction {
  value: string;
  label: string;
  disabled?: boolean;
  /** Renders the item in the danger colour. */
  destructive?: boolean;
}

/** Props for {@link ContextMenu}. */
export interface ContextMenuProps {
  /** The element the menu is attached to. */
  trigger: ReactNode;
  /** Accessible label describing what the menu acts on. */
  triggerLabel: string;
  /** The actions. */
  items: ContextMenuAction[];
  /** Called with the activated action's value. */
  onSelect?: (value: string) => void;
  /** Test handle for queries. */
  testID?: string;
}

/**
 * A hand-drawn context menu. On the web this opens on right-click; there is no
 * right-click on touch, so this adaptation opens on **long-press** and presents
 * the actions as a floating list anchored to the trigger (via the `Modal`
 * portal pattern, like `Menu`). Colours come from `@ghds/tokens`
 * (`comp.contextMenu.*`) via the Restyle theme.
 */
export function ContextMenu({ trigger, triggerLabel, items, onSelect, testID }: ContextMenuProps) {
  const theme = useTheme<Theme>();
  const [open, setOpen] = useState(false);
  const { anchor, measure } = useAnchor();
  const triggerRef = useRef<View>(null);

  const { onLayout, size, drawable } = useSketch({
    inset: theme.borderWidths.default,
    roughness: theme.contextMenuSketch.roughness,
    bowing: theme.contextMenuSketch.bowing,
    radius: theme.borderRadii.md,
  });

  const openMenu = () => {
    setOpen(true);
    measure(triggerRef.current);
  };

  return (
    <>
      <Pressable
        ref={triggerRef}
        onLongPress={openMenu}
        delayLongPress={300}
        accessibilityRole="button"
        accessibilityLabel={triggerLabel}
        accessibilityHint="Long-press for actions"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        aria-haspopup="menu"
        testID={testID}
        style={{ alignSelf: 'flex-start' }}
      >
        {trigger}
      </Pressable>
      <AnchoredOverlayModal
        visible={open}
        label={triggerLabel}
        onClose={() => setOpen(false)}
        scrimLabel="Close menu"
        testID={testID}
      >
        <Box
          onLayout={onLayout}
          backgroundColor="contextMenuBg"
          padding="xs"
          borderRadius="md"
          style={{
            ...anchoredPanelPosition(anchor, theme.spacing.xs),
            minWidth: theme.overlayMinWidths.contextMenu,
          }}
        >
          <SketchBackground
            drawable={drawable}
            size={size}
            strokeColor={theme.colors.contextMenuStroke}
            strokeWidth={theme.borderWidths.default}
            shadowColor={theme.colors.borderSubtle}
          />
          <MenuItemList
            label={triggerLabel}
            items={items}
            onSelect={onSelect}
            onClose={() => setOpen(false)}
            itemColor={(item) =>
              item.disabled
                ? 'textDisabled'
                : item.destructive
                  ? 'contextMenuItemDanger'
                  : 'contextMenuText'
            }
          />
        </Box>
      </AnchoredOverlayModal>
    </>
  );
}
