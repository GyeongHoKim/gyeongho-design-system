import { ellipse, rectangle } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { Label } from '@radix-ui/react-label';
import {
  type ChangeEvent,
  type CSSProperties,
  forwardRef,
  type InputHTMLAttributes,
  useMemo,
  useState,
} from 'react';
import { useFieldId } from '../hooks/useFieldId.js';
import { useInteractionState } from '../hooks/useInteractionState.js';
import { useMergedRefs } from '../hooks/useMergedRefs.js';
import { controlLabelStyle, focusRingStyle, hiddenInputStyle } from '../lib/controlStyles.js';
import { cssVars } from '../lib/cssVars.js';
import { toPx } from '../lib/units.js';
import { SketchSurface, sketchHostStyle } from '../sketch/SketchSurface.js';
import { SKETCH_INSET, SKETCH_STROKE_WIDTH } from '../sketch/sketchStroke.js';
import { useSketch } from '../sketch/useSketch.js';

export interface SliderProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  /** Visible label. Associated to the input via Radix `Label` for accessibility. */
  label?: string;
}

const slider = tokens.comp.slider;
const c = cssVars.comp.slider;
const TRACK_HEIGHT = toPx(tokens.comp.slider.track.height);
const THUMB_SIZE = toPx(tokens.comp.slider.thumb.size);

const DEFAULT_MIN = 0;
const DEFAULT_MAX = 100;
const DEFAULT_STEP = 1;

function resolveThumbStroke(hovered: boolean, focused: boolean, disabled: boolean): string {
  if (disabled) {
    return c.thumb.stroke.disabled;
  }
  if (focused) {
    return c.thumb.stroke.focus;
  }
  return hovered ? c.thumb.stroke.hover : c.thumb.stroke.default;
}

/**
 * A hand-drawn range slider. An invisible `<input type="range">` spans the
 * track and handles dragging, track clicks and the browser's own arrow, Home,
 * End and Page keys, so the component adds no key or pointer handlers. The
 * rail, fill and thumb are drawn from one measured box and seed with
 * `@ghds/sketch-core`, like the dot of `Radio` and the thumb of `Switch`. The
 * thumb is taller than the rail, so the three shapes share one viewBox with
 * their own vertical bounds instead of the hook's single rectangle.
 *
 * It has one thumb and is horizontal only.
 */
export const Slider = forwardRef<HTMLInputElement, SliderProps>(function Slider(
  {
    label,
    value,
    defaultValue,
    min = DEFAULT_MIN,
    max = DEFAULT_MAX,
    step = DEFAULT_STEP,
    disabled = false,
    style,
    onMouseEnter,
    onMouseLeave,
    onFocus,
    onBlur,
    onChange,
    id,
    ...rest
  },
  forwardedRef,
) {
  const inputId = useFieldId(id);

  const { hovered, focused, handlers } = useInteractionState<HTMLInputElement>({
    onMouseEnter,
    onMouseLeave,
    onFocus,
    onBlur,
  });
  // With no `value` or `defaultValue`, the HTML spec puts a range input at the
  // midpoint of min and max. The drawn thumb starts there too, or it would sit
  // at the wrong end until the first interaction.
  const [internalValue, setInternalValue] = useState(() =>
    defaultValue !== undefined ? Number(defaultValue) : (Number(min) + Number(max)) / 2,
  );

  const currentValue = value !== undefined ? Number(value) : internalValue;
  const numericMin = Number(min);
  const numericMax = Number(max);
  const percent =
    numericMax > numericMin
      ? Math.min(1, Math.max(0, (currentValue - numericMin) / (numericMax - numericMin)))
      : 0;

  // Only `size` and `seed` are used; the shapes are built below.
  const {
    ref: sketchRef,
    size,
    seed,
  } = useSketch<HTMLDivElement>({
    shape: 'rectangle',
    roughness: slider.sketch.roughness,
    bowing: slider.sketch.bowing,
    fillStyle: 'solid',
    inset: SKETCH_INSET,
  });

  const railX = SKETCH_INSET;
  const railY = (size.height - TRACK_HEIGHT) / 2 + SKETCH_INSET;
  const railWidth = size.width - SKETCH_INSET * 2;
  const railHeight = Math.max(1, TRACK_HEIGHT - SKETCH_INSET * 2);
  const thumbCenterX = percent * (size.width - THUMB_SIZE) + THUMB_SIZE / 2;
  const thumbX = thumbCenterX - THUMB_SIZE / 2;
  const thumbY = (size.height - THUMB_SIZE) / 2;

  const rail = useMemo(() => {
    if (railWidth <= 0 || size.height <= 0) {
      return null;
    }
    return rectangle(railX, railY, railWidth, railHeight, {
      roughness: slider.sketch.roughness,
      bowing: slider.sketch.bowing,
      seed,
      fillStyle: 'solid',
    });
  }, [railY, railWidth, railHeight, size.height, seed]);

  const fill = useMemo(() => {
    const fillWidth = Math.max(0, Math.min(railWidth, thumbCenterX - railX));
    if (fillWidth <= 0 || size.height <= 0) {
      return null;
    }
    return rectangle(railX, railY, fillWidth, railHeight, {
      roughness: slider.sketch.roughness,
      bowing: slider.sketch.bowing,
      seed,
      fillStyle: 'solid',
    });
  }, [railY, railWidth, railHeight, thumbCenterX, size.height, seed]);

  const thumb = useMemo(() => {
    if (size.width <= 0 || size.height <= 0) {
      return null;
    }
    return ellipse(thumbX, thumbY, THUMB_SIZE, THUMB_SIZE, {
      roughness: slider.sketch.roughness,
      bowing: slider.sketch.bowing,
      seed,
      fillStyle: 'solid',
    });
  }, [thumbX, thumbY, size.width, size.height, seed]);

  const railStroke = disabled ? c.stroke.disabled : c.stroke.default;
  const railFill = disabled ? c.bg.rail.disabled : c.bg.rail.default;
  const fillColor = disabled ? c.bg.fill.disabled : hovered ? c.bg.fill.hover : c.bg.fill.default;
  const thumbFill = disabled ? c.thumb.bg.disabled : c.thumb.bg.default;
  const thumbStroke = resolveThumbStroke(hovered, focused, disabled);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (value === undefined) {
      setInternalValue(Number(event.target.value));
    }
    onChange?.(event);
  };

  const fieldStyle: CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: slider.gap,
    fontFamily: tokens.sys.typography.body.fontFamily,
  };

  const trackStyle: CSSProperties = {
    ...sketchHostStyle,
    display: 'block',
    boxSizing: 'border-box',
    width: '100%',
    height: THUMB_SIZE,
    ...focusRingStyle(focused, c.thumb.stroke.focus),
    ...style,
  };

  const ref = useMergedRefs(sketchRef, forwardedRef);

  return (
    <span style={fieldStyle}>
      {label !== undefined && (
        <Label htmlFor={inputId} style={controlLabelStyle(disabled, c.text)}>
          {label}
        </Label>
      )}
      <span style={trackStyle}>
        <SketchSurface
          drawable={rail}
          width={size.width}
          height={size.height}
          strokeColor={railStroke}
          strokeWidth={SKETCH_STROKE_WIDTH}
          fillColor={railFill}
          fillRendering="fill"
        />
        {fill && (
          <SketchSurface
            drawable={fill}
            width={size.width}
            height={size.height}
            strokeColor={fillColor}
            strokeWidth={SKETCH_STROKE_WIDTH}
            fillColor={fillColor}
            fillRendering="fill"
          />
        )}
        {thumb && (
          <SketchSurface
            drawable={thumb}
            width={size.width}
            height={size.height}
            strokeColor={thumbStroke}
            strokeWidth={SKETCH_STROKE_WIDTH}
            fillColor={thumbFill}
            fillRendering="fill"
          />
        )}
        <input
          {...rest}
          ref={ref}
          type="range"
          id={inputId}
          min={min}
          max={max}
          step={step}
          value={value}
          defaultValue={value === undefined ? defaultValue : undefined}
          disabled={disabled}
          style={hiddenInputStyle(disabled)}
          onChange={handleChange}
          {...handlers}
        />
      </span>
    </span>
  );
});
