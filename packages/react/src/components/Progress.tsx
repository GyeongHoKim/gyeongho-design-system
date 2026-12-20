import { tokens } from '@ghds/tokens';
import { type CSSProperties, forwardRef, type HTMLAttributes, useRef } from 'react';
import { useLoopingAnimation } from '../hooks/useLoopingAnimation.js';
import { useMergedRefs } from '../hooks/useMergedRefs.js';
import { useSketch } from '../hooks/useSketch.js';
import { cssVars } from '../lib/cssVars.js';
import { SKETCH_INSET, SKETCH_STROKE_WIDTH } from '../lib/sketchStroke.js';
import { outlineRadius, toPx } from '../lib/units.js';
import { SketchSurface, sketchHostStyle } from './SketchSurface.js';

export interface ProgressProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Current value. Omit for an indeterminate bar. */
  value?: number;
  /** Maximum value. Defaults to `100`. */
  max?: number;
  /**
   * Accessible name describing what is progressing. There is no default, so pass this, or
   * `aria-labelledby` to point at visible text.
   */
  label?: string;
}

const progress = tokens.comp.progress;
const c = cssVars.comp.progress;
const TRACK_HEIGHT = toPx(tokens.comp.progress.track.height);
/** Pill radius shared with the clip; `roundedRectangle` clamps it to half the height. */
const RADIUS = toPx(progress.radius);
const DURATION_MS = Number.parseFloat(progress.duration);
/** Width of the sweeping segment while indeterminate. */
const INDETERMINATE_SEGMENT = '40%';
const SWEEP_KEYFRAMES: Keyframe[] = [
  { transform: 'translateX(-100%)' },
  { transform: 'translateX(250%)' },
];

/**
 * A hand-drawn progress bar. The rail and fill are sketchy pills from
 * `@ghds/sketch-core`; every colour, height and sketch parameter comes from
 * `@ghds/tokens` (`comp.progress.*`). Pass a `value` for a determinate bar, or
 * omit it for an indeterminate sweep (suppressed under
 * `prefers-reduced-motion: reduce`).
 *
 * Exposed as `role="progressbar"` with the appropriate `aria-value*`.
 */
export const Progress = forwardRef<HTMLDivElement, ProgressProps>(function Progress(
  { value, max = 100, label, 'aria-label': ariaLabel = label, style, ...rest },
  forwardedRef,
) {
  // A `NaN` value (e.g. `loaded / total` with `total === 0`) is treated as
  // indeterminate — matching `<gh-progress>` — rather than rendering an invalid
  // `NaN%` width and `aria-valuenow="NaN"`.
  const indeterminate = value === undefined || Number.isNaN(value);
  const percent = indeterminate ? 0 : Math.min(1, Math.max(0, value / max));

  const {
    ref: railRef,
    drawable: railDrawable,
    size: railSize,
  } = useSketch<HTMLDivElement>({
    roughness: progress.sketch.roughness,
    bowing: progress.sketch.bowing,
    fillStyle: 'solid',
    inset: SKETCH_INSET,
    // Follow the pill clip (or a caller's `style.borderRadius` on the track)
    // instead of drawing square ends it cuts off.
    radius: outlineRadius(style?.borderRadius, progress.radius),
  });

  const {
    ref: fillRef,
    drawable: fillDrawable,
    size: fillSize,
  } = useSketch<HTMLDivElement>({
    roughness: progress.sketch.roughness,
    bowing: progress.sketch.bowing,
    fillStyle: 'solid',
    inset: SKETCH_INSET,
    // Follow the pill clip instead of drawing square ends it cuts off.
    radius: RADIUS,
  });

  const rootRef = useMergedRefs(railRef, forwardedRef);
  const fillWrapperRef = useRef<HTMLDivElement>(null);

  useLoopingAnimation(fillWrapperRef, SWEEP_KEYFRAMES, {
    durationMs: DURATION_MS * 3,
    easing: 'ease-in-out',
    enabled: indeterminate,
  });

  const trackStyle: CSSProperties = {
    ...sketchHostStyle,
    position: 'relative',
    boxSizing: 'border-box',
    width: '100%',
    height: TRACK_HEIGHT,
    borderRadius: progress.radius,
    overflow: 'hidden',
    ...style,
  };

  const fillWrapperStyle: CSSProperties = {
    ...sketchHostStyle,
    position: 'absolute',
    top: 0,
    left: 0,
    height: '100%',
    width: indeterminate ? INDETERMINATE_SEGMENT : `${percent * 100}%`,
    borderRadius: progress.radius,
    overflow: 'hidden',
  };

  return (
    <div
      ref={rootRef}
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuemin={indeterminate ? undefined : 0}
      aria-valuemax={indeterminate ? undefined : max}
      aria-valuenow={indeterminate ? undefined : value}
      style={trackStyle}
      {...rest}
    >
      <SketchSurface
        drawable={railDrawable}
        width={railSize.width}
        height={railSize.height}
        strokeColor={c.stroke.rail}
        strokeWidth={SKETCH_STROKE_WIDTH}
        fillColor={c.bg.rail}
        fillRendering="fill"
      />
      <div ref={fillWrapperRef} style={fillWrapperStyle}>
        <div ref={fillRef} style={{ width: '100%', height: '100%' }}>
          <SketchSurface
            drawable={fillDrawable}
            width={fillSize.width}
            height={fillSize.height}
            strokeColor={c.stroke.fill}
            strokeWidth={SKETCH_STROKE_WIDTH}
            fillColor={c.bg.fill}
            fillRendering="fill"
          />
        </div>
      </div>
    </div>
  );
});
