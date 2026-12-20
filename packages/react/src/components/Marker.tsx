import { tokens } from '@ghds/tokens';
import { type CSSProperties, forwardRef, type HTMLAttributes } from 'react';
import { useForcedColors } from '../hooks/useForcedColors.js';
import { useInlineSketch } from '../hooks/useInlineSketch.js';
import { useMergedRefs } from '../hooks/useMergedRefs.js';
import { cssVars } from '../lib/cssVars.js';
import { toPx } from '../lib/units.js';
import { sketchHostStyle } from './SketchSurface.js';

/** Highlight tone of a {@link Marker}. */
export type MarkerVariant = 'default' | 'success' | 'info' | 'danger';

export interface MarkerProps extends HTMLAttributes<HTMLElement> {
  /** Highlight colour. Defaults to `'default'` (a warm highlighter yellow). */
  variant?: MarkerVariant;
}

const c = cssVars.comp.marker;
const FILL_STROKE_WIDTH = toPx(tokens.sys.border.width.thick);

/**
 * The highlight layer sits at the mark's `left: 0; top: 0` and paints behind
 * the text (`z-index: -1` inside the mark's own stacking context). It overflows
 * freely: on a wrapped mark, later lines can start left of that origin.
 */
const SURFACE_STYLE: CSSProperties = {
  position: 'absolute',
  left: 0,
  top: 0,
  overflow: 'visible',
  pointerEvents: 'none',
  zIndex: -1,
};

/**
 * A hand-drawn highlighter. Wraps inline text in a semantic `<mark>` and paints
 * loose hachure strokes behind each line of it (`@ghds/sketch-core`) — a fill
 * with no outline box, matching `gh-marker` — so the words stay readable
 * through the scribble, including text that wraps across lines. The highlight
 * colour comes from `@ghds/tokens` (`comp.marker.*`); the text colour is
 * inherited, except in high contrast mode.
 */
export const Marker = forwardRef<HTMLElement, MarkerProps>(function Marker(
  { variant = 'default', children, style, ...rest },
  forwardedRef,
) {
  const {
    ref: sketchRef,
    surfaceRef,
    fillPaths,
    extent,
  } = useInlineSketch<HTMLElement>({
    roughness: tokens.comp.marker.sketch.roughness,
    bowing: tokens.comp.marker.sketch.bowing,
    hachureGap: tokens.sys.sketch.hachureGap,
    hachureAngle: tokens.sys.sketch.hachureAngle,
  });

  const forcedColors = useForcedColors();
  const ref = useMergedRefs(sketchRef, forwardedRef);
  const color = c.color[variant];

  const rootStyle: CSSProperties = {
    ...sketchHostStyle,
    display: 'inline',
    background: 'transparent',
    // In high contrast mode browsers replace an inherited colour on a <mark> with their
    // own, which can be unreadable; they keep a colour that is set (GHD-137).
    color: forcedColors ? cssVars.sys.color.text.primary : 'inherit',
    forcedColorAdjust: 'auto',
    // A little horizontal breathing room so the scribble overshoots the glyphs.
    padding: `0 ${tokens.sys.spacing.xs}`,
    ...style,
  };

  const wordsStyle: CSSProperties = {
    position: 'relative',
    // The strokes have the user's accent colour in high contrast mode, which the text
    // need not be readable on, so they show around the words only.
    ...(forcedColors ? { background: cssVars.sys.color.bg.canvas } : {}),
  };

  return (
    <mark ref={ref} style={rootStyle} {...rest}>
      <svg
        ref={surfaceRef}
        aria-hidden="true"
        focusable="false"
        width={extent.width}
        height={extent.height}
        style={SURFACE_STYLE}
      >
        {fillPaths.map((d, i) => (
          <path
            // biome-ignore lint/suspicious/noArrayIndexKey: paths are a fixed, ordered IR list
            key={i}
            d={d}
            fill="none"
            stroke={color}
            strokeWidth={FILL_STROKE_WIDTH}
            strokeLinecap="round"
          />
        ))}
      </svg>
      <span style={wordsStyle}>{children}</span>
    </mark>
  );
});
