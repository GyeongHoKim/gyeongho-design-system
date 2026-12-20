import type { SketchDrawable } from '@ghds/sketch-core';
import { type CSSProperties, type JSX, useCallback, useRef } from 'react';

/**
 * How to paint `fillPaths`. Closed-ring fills (`solid`/`dots`) are *filled*;
 * line-based fills (`hachure`/`cross-hatch`/`zigzag`) are *stroked*.
 */
export type FillRendering = 'fill' | 'stroke';

export interface SketchSurfaceProps {
  /** IR from `useSketch`; while `null`, only the {@link placeholderRadius} box renders. */
  drawable: SketchDrawable | null;
  /** Measured box used for the SVG viewBox. */
  width: number;
  height: number;
  /** Outline color (a `sys`/`comp` color token). */
  strokeColor: string;
  /** Outline width in px (a border-width token). */
  strokeWidth: number;
  /** Outline dash pattern (border-width tokens); the dashes get flat ends. Omit for a continuous line. */
  strokeDasharray?: string;
  /** Fill color (a `sys`/`comp` color token). Omit for outline-only shapes. */
  fillColor?: string;
  /** Whether `fillPaths` are filled regions or stroked lines. */
  fillRendering?: FillRendering;
  /** Stroke width for line-based fills. */
  fillStrokeWidth?: number;
  /** Shadow-layer color (a muted token). Drawn only when `shadowPaths` exist. */
  shadowColor?: string;
  /**
   * Paints a plain box in `fillColor` until the sketch is drawn, with this corner
   * radius (px). For a label that can be read only on the fill: the sketch needs a
   * measured box, so server-rendered HTML does not have it yet (GHD-141).
   */
  placeholderRadius?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * The style every host of a {@link SketchSurface} must apply to its root
 * element. The surface paints at `z-index: -1` (see {@link BASE_STYLE}), so the
 * host has to establish its own stacking context — otherwise that negative
 * layer is hoisted to an ancestor's stacking context and painted behind any
 * opaque-background container (card, panel, section), hiding the sketch and,
 * for filled components, the light label (GHD-44). `position: relative` also
 * makes the absolutely-positioned surface size to the host's border box.
 * A floating panel spreads its `floatingStyles` after this one, since the
 * panel needs `position: fixed`, which contains the surface just as well.
 *
 * Exported so the requirement lives next to the `z-index: -1` it compensates
 * for, rather than being re-derived by each consumer.
 */
export const sketchHostStyle: CSSProperties = {
  position: 'relative',
  isolation: 'isolate',
};

/**
 * Set on the host of a {@link SketchSurface} while it paints a region fill
 * (`fillRendering="fill"`), never for a line-based fill. axe-core
 * mis-orders the fill's `z-index: -1` SVG behind the page background, so it
 * measures text on a fill against the page and reports false contrast
 * failures. For text whose nearest painted ancestor is a host with this
 * attribute, the React Storybook measures contrast against the fill itself
 * instead, and `@ghds/tokens` validates every default text pairing drawn on a
 * sketch fill (GHD-106).
 */
export const SKETCH_FILL_HOST_ATTRIBUTE = 'data-ghds-sketch-fill';

const BASE_STYLE: CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  overflow: 'visible',
  pointerEvents: 'none',
  // Decorative layer paints behind the component's in-flow content (which keeps
  // its natural stacking) without needing a wrapper around that content.
  zIndex: -1,
};

/**
 * Renders a {@link SketchDrawable} as an inline, decorative `<svg>` positioned
 * behind a component's content. It owns no design values — every color and
 * width is passed in from a token by the parent component. The element is
 * `aria-hidden` because it is purely presentational.
 */
export function SketchSurface({
  drawable,
  width,
  height,
  strokeColor,
  strokeWidth,
  strokeDasharray,
  fillColor,
  fillRendering = 'fill',
  fillStrokeWidth = 1,
  shadowColor,
  placeholderRadius,
  className,
  style,
}: SketchSurfaceProps): JSX.Element | null {
  // Marks the host (see SKETCH_FILL_HOST_ATTRIBUTE). Handles the `null` call
  // rather than returning a cleanup, so it also unmarks under React 18.
  const markedHost = useRef<HTMLElement | null>(null);
  const markFillHost = useCallback((svg: SVGSVGElement | null) => {
    if (svg) {
      markedHost.current = svg.parentElement;
      markedHost.current?.setAttribute(SKETCH_FILL_HOST_ATTRIBUTE, '');
    } else {
      markedHost.current?.removeAttribute(SKETCH_FILL_HOST_ATTRIBUTE);
      markedHost.current = null;
    }
  }, []);

  if (drawable === null || width <= 0 || height <= 0) {
    if (placeholderRadius === undefined || fillColor === undefined) {
      return null;
    }
    return (
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          // The sketch keeps the same distance, so that its outline is not clipped.
          inset: strokeWidth,
          zIndex: BASE_STYLE.zIndex,
          pointerEvents: 'none',
          background: fillColor,
          borderRadius: placeholderRadius,
        }}
      />
    );
  }

  const fillAsRegion = fillRendering === 'fill';

  // Only a fill painted as a region covers the box behind the text. Line-based
  // fills (hachure, cross-hatch, zigzag) let the page show between the lines,
  // so text on them is measured against the page as usual.
  const paintsFill = fillAsRegion && fillColor !== undefined && drawable.fillPaths.length > 0;

  return (
    <svg
      ref={paintsFill ? markFillHost : undefined}
      aria-hidden="true"
      focusable="false"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      style={{ ...BASE_STYLE, ...style }}
    >
      <title>decorative sketch outline</title>
      {shadowColor !== undefined &&
        drawable.shadowPaths?.map((d, i) => (
          <path
            // biome-ignore lint/suspicious/noArrayIndexKey: paths are a fixed, ordered IR list
            key={`shadow-${i}`}
            d={d}
            fill="none"
            stroke={shadowColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      {fillColor !== undefined &&
        drawable.fillPaths.map((d, i) => (
          <path
            // biome-ignore lint/suspicious/noArrayIndexKey: paths are a fixed, ordered IR list
            key={`fill-${i}`}
            d={d}
            fill={fillAsRegion ? fillColor : 'none'}
            fillRule="evenodd"
            stroke={fillAsRegion ? 'none' : fillColor}
            strokeWidth={fillAsRegion ? undefined : fillStrokeWidth}
            strokeLinecap="round"
          />
        ))}
      {drawable.strokePaths.map((d, i) => (
        <path
          // biome-ignore lint/suspicious/noArrayIndexKey: paths are a fixed, ordered IR list
          key={`stroke-${i}`}
          d={d}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={strokeDasharray}
          strokeLinecap={strokeDasharray ? 'butt' : 'round'}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
