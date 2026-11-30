import type { SketchDrawable } from '@ghds/sketch-core';
import { StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Size } from './options.js';

/**
 * How to paint `fillPaths`, as in the React adapter's `SketchSurface`.
 * Closed-ring fills (`solid`/`dots`) are *filled*; line-based fills
 * (`hachure`/`cross-hatch`/`zigzag`) are *stroked*.
 */
export type FillRendering = 'fill' | 'stroke';

/**
 * Style for content drawn on top of a {@link SketchBackground}. React Native
 * lays every view out as `position: relative`, but react-native-web gives that
 * default only to View and Text. Anything else (TextInput, Picker,
 * react-native-svg's Svg) is unpositioned on web, so the absolutely positioned
 * background, solid fill included, is painted over it. Spread this into such a
 * child's style; on native it restates the default.
 */
export const SKETCH_CONTENT_STYLE = { position: 'relative' } as const;

/** Props for {@link SketchBackground}. Colors are token hex values, not keys. */
export interface SketchBackgroundProps {
  /** Outline IR from `useSketch`. When `null`, nothing is rendered. */
  drawable: SketchDrawable | null;
  /** Measured size of the host element. */
  size: Size;
  /** Stroke color for the outline (`d` strings in `strokePaths`). */
  strokeColor: string;
  /** Stroke width in px (border width token). */
  strokeWidth: number;
  /** Color for the fill (`fillPaths`). Omit to leave the shape unfilled. */
  fillColor?: string;
  /**
   * Whether `fillPaths` are filled regions (`'fill'`, the default, for `solid`)
   * or stroked lines (`'stroke'`, for `hachure` and other line fills).
   */
  fillRendering?: FillRendering;
  /** Color for the offset elevation shadow (`shadowPaths`). Omit ⇒ no shadow. */
  shadowColor?: string;
}

/**
 * Renders a sketch-core {@link SketchDrawable} as an absolutely-positioned
 * `react-native-svg` layer behind a component's content. This is the only
 * rendering difference from the web adapter: the same `d` strings are injected
 * into `<Path>` (RN) instead of `<path>` (DOM). All colors come from the
 * caller, which sources them from `@ghds/tokens`.
 */
export function SketchBackground({
  drawable,
  size,
  strokeColor,
  strokeWidth,
  fillColor,
  fillRendering = 'fill',
  shadowColor,
}: SketchBackgroundProps) {
  const fillAsRegion = fillRendering === 'fill';
  if (!drawable || size.width <= 0 || size.height <= 0) {
    return null;
  }

  return (
    <Svg
      pointerEvents="none"
      width={size.width}
      height={size.height}
      style={StyleSheet.absoluteFill}
    >
      {shadowColor
        ? drawable.shadowPaths?.map((d, i) => (
            <Path
              // biome-ignore lint/suspicious/noArrayIndexKey: paths are a fixed, ordered IR list; `d` can repeat (zero-length segment)
              key={`shadow-${i}`}
              d={d}
              stroke={shadowColor}
              strokeWidth={strokeWidth}
              fill="none"
              strokeLinecap="round"
            />
          ))
        : null}
      {fillColor
        ? drawable.fillPaths.map((d, i) => (
            <Path
              // biome-ignore lint/suspicious/noArrayIndexKey: paths are a fixed, ordered IR list; `d` can repeat (zero-length segment)
              key={`fill-${i}`}
              d={d}
              fill={fillAsRegion ? fillColor : 'none'}
              fillRule="evenodd"
              stroke={fillAsRegion ? 'none' : fillColor}
              strokeWidth={fillAsRegion ? undefined : strokeWidth}
              strokeLinecap="round"
            />
          ))
        : null}
      {drawable.strokePaths.map((d, i) => (
        <Path
          // biome-ignore lint/suspicious/noArrayIndexKey: paths are a fixed, ordered IR list; `d` can repeat (zero-length segment)
          key={`stroke-${i}`}
          d={d}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}
