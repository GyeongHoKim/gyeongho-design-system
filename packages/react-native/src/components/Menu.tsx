import { useTheme } from '@shopify/restyle';
import { useRef, useState } from 'react';
import { Pressable, type View } from 'react-native';
import { AnchoredOverlayModal, anchoredPanelPosition, useAnchor } from '../anchoredOverlay.js';
import { MenuItemList } from '../menuItemList.js';
import { SketchBackground } from '../sketch/SketchBackground.js';
import { useSketch } from '../sketch/useSketch.js';
import { Box, Text } from '../theme/primitives.js';
import type { Theme } from '../theme/theme.js';

/** One menu entry. */
export interface MenuItem {
  value: string;
  label: string;
  disabled?: boolean;
}

/** Props for {@link Menu}. */
export interface MenuProps {
  /** Trigger button label. */
  label: string;
  /** Menu entries. */
  items: MenuItem[];
  /** Called with the value of the activated item. */
  onSelect?: (value: string) => void;
  /** Disables the whole menu. */
  disabled?: boolean;
  /** Test handle for queries. */
  testID?: string;
}

/**
 * A hand-drawn menu (dropdown). A trigger button opens a `Modal` panel of items
 * anchored beneath it (position measured with `measureInWindow`). Selection is
 * by tap; the current-page/keyboard roving model of the web builds is not wired
 * on React Native. Colours and sketch parameters come from `@ghds/tokens` via
 * the Restyle theme (`comp.menu.*`).
 */
export function Menu({ label, items, onSelect, disabled = false, testID }: MenuProps) {
  const theme = useTheme<Theme>();
  const [open, setOpen] = useState(false);
  const { anchor, measure } = useAnchor();
  const triggerRef = useRef<View>(null);

  const { onLayout, size, drawable } = useSketch({
    inset: theme.borderWidths.default,
    roughness: theme.menuSketch.roughness,
    bowing: theme.menuSketch.bowing,
  });

  const openMenu = () => {
    setOpen(true);
    measure(triggerRef.current);
  };

  return (
    <>
      <Pressable
        ref={triggerRef}
        onPress={disabled ? undefined : openMenu}
        onLayout={onLayout}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: open, disabled }}
        aria-haspopup="menu"
        aria-expanded={open}
        testID={testID}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.xs,
          alignSelf: 'flex-start',
          backgroundColor: theme.colors.menuTriggerBg,
        }}
      >
        <SketchBackground
          drawable={drawable}
          size={size}
          strokeColor={theme.colors.menuTriggerStroke}
          strokeWidth={theme.borderWidths.default}
        />
        <Text variant="label" color="menuTriggerText">
          {label}
        </Text>
      </Pressable>
      <AnchoredOverlayModal
        visible={open}
        label={label}
        onClose={() => setOpen(false)}
        scrimLabel="Close menu"
        testID={testID}
      >
        <Box
          backgroundColor="menuPanelBg"
          padding="xs"
          style={{
            ...anchoredPanelPosition(anchor, theme.spacing.xs),
            minWidth: Math.max(anchor?.width ?? 0, theme.overlayMinWidths.menu),
            borderWidth: theme.borderWidths.default,
            borderColor: theme.colors.menuPanelStroke,
            borderRadius: theme.borderRadii.md,
          }}
        >
          <MenuItemList
            label={label}
            items={items}
            onSelect={onSelect}
            onClose={() => setOpen(false)}
            itemColor={(item) => (item.disabled ? 'menuItemTextDisabled' : 'menuItemTextDefault')}
          />
        </Box>
      </AnchoredOverlayModal>
    </>
  );
}
