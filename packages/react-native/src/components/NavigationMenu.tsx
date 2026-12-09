import { useTheme } from '@shopify/restyle';
import { useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { PanelCloseButton } from '../panelClose.js';
import { panelScrimProps } from '../scrim.js';
import { SketchBackground } from '../sketch/SketchBackground.js';
import { useSketch } from '../sketch/useSketch.js';
import { Box, PortalModal as Modal, Text } from '../theme/primitives.js';
import type { Theme } from '../theme/theme.js';

/** A leaf link within a {@link NavigationMenuItem}. */
export interface NavigationMenuLink {
  value: string;
  label: string;
  description?: string;
}

/** One top-level entry in a {@link NavigationMenu}. */
export interface NavigationMenuItem {
  value: string;
  label: string;
  /** When present, tapping opens a panel of these links instead of selecting. */
  links?: NavigationMenuLink[];
}

/** Props for {@link NavigationMenu}. */
export interface NavigationMenuProps {
  /** The top-level entries. */
  items: NavigationMenuItem[];
  /** Currently active value (a top-level or link value). */
  value?: string;
  /** Called with the activated leaf/link value. */
  onSelect?: (value: string) => void;
  /** Accessible label. */
  accessibilityLabel?: string;
  /** Test handle for queries. */
  testID?: string;
}

/**
 * Marks the entry or link for the current `value`. The web uses
 * `aria-current="page"`, as the Web Components menu does; `aria-selected` is
 * not allowed on a link, button or menu item. iOS and Android have no "current"
 * state, so they announce it as selected; `false` is explicit so that TalkBack
 * announces "unselected" when the value moves on (GHD-125).
 */
function currentProps(active: boolean): Readonly<Record<never, never>> {
  if (Platform.OS !== 'web') {
    return { 'aria-selected': active } as Readonly<Record<never, never>>;
  }
  return (active ? { 'aria-current': 'page' } : {}) as Readonly<Record<never, never>>;
}

/**
 * Enter on a web link: react-native-web leaves it to the browser, which follows
 * an `href`. These links have none, only `onSelect` (GHD-125).
 */
function linkKeyProps(onActivate: () => void): Readonly<Record<never, never>> {
  if (Platform.OS !== 'web') {
    return {};
  }
  return {
    onKeyDown: (event: { key: string; repeat: boolean }) => {
      if (event.key === 'Enter' && !event.repeat) {
        onActivate();
      }
    },
  } as Readonly<Record<never, never>>;
}

interface Anchor {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * A hand-drawn navigation menu. The desktop web build reveals content panels on
 * hover; touch has no hover, so an entry with `links` opens its panel on **tap**
 * (via the `Modal` portal pattern) and a leaf entry selects immediately. The
 * whole bar scrolls horizontally on narrow screens.
 *
 * Like the React and Web Components menus, the bar is a `navigation` landmark
 * with a list of entries: an entry with `links` is a button that opens a menu,
 * any other entry is a link (GHD-125). Colours come from
 * `@ghds/tokens` (`comp.navigationMenu.*`) via the Restyle theme.
 */
export function NavigationMenu({
  items,
  value,
  onSelect,
  accessibilityLabel,
  testID,
}: NavigationMenuProps) {
  const theme = useTheme<Theme>();
  const [openValue, setOpenValue] = useState<string | null>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const triggerRefs = useRef<Record<string, View | null>>({});

  const { onLayout, size, drawable } = useSketch({
    inset: theme.borderWidths.default,
    roughness: theme.navigationMenuSketch.roughness,
    bowing: theme.navigationMenuSketch.bowing,
    radius: theme.borderRadii.md,
  });

  const openItem = items.find((item) => item.value === openValue) ?? null;

  const handleTrigger = (item: NavigationMenuItem) => {
    if (item.links && item.links.length > 0) {
      setOpenValue(item.value);
      triggerRefs.current[item.value]?.measureInWindow((x, y, width, height) => {
        setAnchor({ x, y, width, height });
      });
    } else {
      onSelect?.(item.value);
    }
  };

  const selectLink = (link: NavigationMenuLink) => {
    onSelect?.(link.value);
    setOpenValue(null);
  };

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        role="navigation"
        accessibilityLabel={accessibilityLabel}
        testID={testID}
        contentContainerStyle={{ padding: theme.spacing.xs }}
      >
        <View role="list" style={{ flexDirection: 'row', gap: theme.spacing.xs }}>
          {items.map((item) => {
            const active = item.value === value;
            const hasLinks = Boolean(item.links && item.links.length > 0);
            return (
              <View key={item.value} role="listitem">
                <Pressable
                  ref={(node) => {
                    triggerRefs.current[item.value] = node;
                  }}
                  onPress={() => handleTrigger(item)}
                  role={hasLinks ? 'button' : 'link'}
                  accessibilityLabel={item.label}
                  // react-native-web ignores `accessibilityState`; `aria-*` reaches
                  // the DOM and the native accessibility state alike.
                  aria-expanded={hasLinks ? openValue === item.value : undefined}
                  aria-haspopup={hasLinks ? 'menu' : undefined}
                  {...currentProps(active)}
                  {...(hasLinks ? {} : linkKeyProps(() => handleTrigger(item)))}
                  testID={testID ? `${testID}-${item.value}` : undefined}
                  style={{
                    paddingHorizontal: theme.spacing.sm,
                    paddingVertical: theme.spacing.xs,
                    borderRadius: theme.borderRadii.md,
                  }}
                >
                  <Text
                    variant="label"
                    color={active ? 'navigationMenuTextActive' : 'navigationMenuTextDefault'}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      </ScrollView>
      <Modal
        visible={openItem !== null}
        // react-native-web gives the overlay `role="dialog"`; name it (GHD-117).
        accessibilityLabel={openItem?.label}
        transparent
        // No fade: while one runs, react-native-web leaves the overlay's `aria-modal`
        // without a role. React and Web Components do not fade either (GHD-117).
        animationType="none"
        onRequestClose={() => setOpenValue(null)}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setOpenValue(null)}
          {...panelScrimProps()}
          testID={testID ? `${testID}-scrim` : undefined}
        />
        {openItem !== null && (
          // The panel holds the menu and, after it, the close button: a menu
          // contains only its items (GHD-120).
          <Box
            onLayout={onLayout}
            backgroundColor="navigationMenuBg"
            padding="sm"
            borderRadius="md"
            style={{
              position: 'absolute',
              top: (anchor ? anchor.y + anchor.height : 0) + theme.spacing.xs,
              left: anchor?.x ?? 0,
              minWidth: theme.overlayMinWidths.navigationMenu,
              maxWidth: theme.spacing['2xl'] * 6,
            }}
          >
            <SketchBackground
              drawable={drawable}
              size={size}
              strokeColor={theme.colors.navigationMenuStroke}
              strokeWidth={theme.borderWidths.default}
              shadowColor={theme.colors.borderSubtle}
            />
            <Box role="menu" accessibilityLabel={openItem.label}>
              {openItem.links?.map((link) => (
                <Pressable
                  key={link.value}
                  onPress={() => selectLink(link)}
                  accessibilityRole="menuitem"
                  {...currentProps(link.value === value)}
                  style={{
                    paddingHorizontal: theme.spacing.sm,
                    paddingVertical: theme.spacing.xs,
                    borderRadius: theme.borderRadii.sm,
                  }}
                >
                  <Text variant="label" color="navigationMenuTextDefault">
                    {link.label}
                  </Text>
                  {link.description !== undefined && (
                    <Text variant="caption" color="textSecondary">
                      {link.description}
                    </Text>
                  )}
                </Pressable>
              ))}
            </Box>
            {/* Touch screen readers have no Escape key (GHD-120). */}
            <PanelCloseButton label="Close" onPress={() => setOpenValue(null)} />
          </Box>
        )}
      </Modal>
    </>
  );
}
