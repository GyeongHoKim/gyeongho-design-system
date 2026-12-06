import { ICON_VIEWBOX, type IconName, iconPaths, iconSeed } from '@ghds/icons';
import { path } from '@ghds/sketch-core';
import { useTheme } from '@shopify/restyle';
import { createContext, useContext, useMemo } from 'react';
import Svg, { Path } from 'react-native-svg';
import { SKETCH_CONTENT_STYLE } from '../sketch/SketchBackground.js';
import type { Theme } from '../theme/theme.js';

/** Semantic icon size, mapped to `sys.icon.size.*` theme tokens. */
export type IconSize = 'sm' | 'md' | 'lg';

/** Props for {@link Icon}. */
export interface IconProps {
  /** Which icon to render (a key of `@ghds/icons`). */
  name: IconName;
  /** Size role. Defaults to `'md'`. */
  size?: IconSize;
  /**
   * Stroke color (a token hex value). Defaults to the `iconDefault` theme color.
   */
  color?: string;
  /**
   * Accessible label. When set (non-empty), the icon is exposed as an
   * accessibility element (`accessible`, required for VoiceOver on iOS) with
   * the image role and this label; otherwise it is decorative and hidden from
   * assistive tech.
   */
  label?: string;
  /** Test handle for queries. */
  testID?: string;
}

/**
 * The foreground colour an {@link Icon} uses when it gets no `color` prop. React
 * Native has no `currentColor`, so a component that paints its own background
 * and foreground (a pressed Toggle, say) provides its text colour here, and a
 * leading icon follows it as it would on the web. Defaults to `iconDefault`.
 */
export const IconColorContext = createContext<string | undefined>(undefined);

/**
 * A hand-drawn icon. The path geometry is the single source of truth in
 * `@ghds/icons`; it is sketched by `@ghds/sketch-core` (so it matches the rest
 * of GHDS) and rendered via `react-native-svg` — the only platform difference
 * from the web adapter. Size and default color come from `@ghds/tokens` (via the
 * Restyle theme), or from an enclosing {@link IconColorContext}. The seed is
 * derived from the icon name, so an icon looks identical everywhere.
 */
export function Icon({ name, size = 'md', color, label, testID }: IconProps) {
  const theme = useTheme<Theme>();
  const { roughness, bowing } = theme.sketch;

  const drawable = useMemo(
    () => path(iconPaths[name], { roughness, bowing, seed: iconSeed(name) }),
    [name, roughness, bowing],
  );

  const dimension = theme.iconSizes[size];
  const contextColor = useContext(IconColorContext);
  const stroke = color ?? contextColor ?? theme.colors.iconDefault;

  return (
    <Svg
      testID={testID}
      width={dimension}
      height={dimension}
      viewBox={`0 0 ${ICON_VIEWBOX} ${ICON_VIEWBOX}`}
      // On web an unpositioned svg is painted under a SketchBackground sibling;
      // a checked Checkbox's mark vanished under the solid fill (GHD-96).
      style={SKETCH_CONTENT_STYLE}
      accessible={label ? true : undefined}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      accessibilityElementsHidden={label ? undefined : true}
      importantForAccessibility={label ? 'auto' : 'no-hide-descendants'}
    >
      {drawable.strokePaths.map((d, i) => (
        <Path
          // A zero-length segment (a `Z` back at the subpath's start) sketches
          // to the same path data on both passes, so the data cannot be the
          // key (GHD-118). The list changes only with the icon and the sketch
          // settings, so the index is stable.
          // biome-ignore lint/suspicious/noArrayIndexKey: paths are a fixed, ordered IR list
          key={i}
          d={d}
          stroke={stroke}
          strokeWidth={theme.borderWidths.default}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}
