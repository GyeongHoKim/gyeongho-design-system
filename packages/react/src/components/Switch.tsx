import { ellipse } from '@ghds/sketch-core';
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

export interface SwitchProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size' | 'role' | 'aria-checked'> {
  /** Visible label. Associated to the input via Radix `Label` for accessibility. */
  label?: string;
}

const sw = tokens.comp.switch;
const c = cssVars.comp.switch;
const TRACK_WIDTH = toPx(tokens.comp.switch.track.width);
const TRACK_HEIGHT = toPx(tokens.comp.switch.track.height);
const THUMB_SIZE = toPx(tokens.comp.switch.thumb.size);
const THUMB_INSET = toPx(tokens.comp.switch.thumb.inset);

function resolveTrackFill(checked: boolean, hovered: boolean, disabled: boolean): string {
  if (disabled) {
    return checked ? c.bg.on.disabled : c.bg.off.disabled;
  }
  if (!checked) {
    return c.bg.off.default;
  }
  return hovered ? c.bg.on.hover : c.bg.on.default;
}

/**
 * A hand-drawn switch (toggle). Renders a real
 * `<input type="checkbox" role="switch">`. Browsers compute `aria-checked` from
 * the native `checked` property even with the role override, so Space toggles
 * it and assistive tech announces it correctly without a custom keydown
 * handler. The track comes from `@ghds/sketch-core` (via {@link useSketch});
 * the thumb is a second, smaller ellipse computed directly from
 * `@ghds/sketch-core`, positioned left/right based on checked state.
 */
export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  {
    label,
    checked,
    defaultChecked,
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
  const [internalChecked, setInternalChecked] = useState(defaultChecked ?? false);

  const isChecked = checked ?? internalChecked;

  const {
    ref: sketchRef,
    drawable,
    size,
    seed,
  } = useSketch<HTMLDivElement>({
    shape: 'rectangle',
    roughness: sw.sketch.roughness,
    bowing: sw.sketch.bowing,
    fillStyle: 'solid',
    inset: SKETCH_INSET,
  });

  const thumb = useMemo(() => {
    if (size.width <= 0 || size.height <= 0) {
      return null;
    }
    const y = (size.height - THUMB_SIZE) / 2;
    const x = isChecked ? size.width - THUMB_SIZE - THUMB_INSET : THUMB_INSET;
    return ellipse(x, y, THUMB_SIZE, THUMB_SIZE, {
      roughness: sw.sketch.roughness,
      bowing: sw.sketch.bowing,
      seed,
      fillStyle: 'solid',
    });
  }, [isChecked, size, seed]);

  const trackFill = resolveTrackFill(isChecked, hovered, disabled);
  const trackStroke = disabled
    ? c.stroke.disabled
    : isChecked
      ? c.stroke.checked
      : c.stroke.default;
  // The thumb follows the state like the track: a thumb that contrasts with the
  // off track in each theme, a light thumb on the filled on track, so each keeps 3:1 (GHD-98).
  const thumbColor = disabled
    ? c.thumb.color.disabled
    : isChecked
      ? c.thumb.color.checked
      : c.thumb.color.default;

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (checked === undefined) {
      setInternalChecked(event.target.checked);
    }
    onChange?.(event);
  };

  const fieldStyle: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: sw.gap,
    fontFamily: tokens.sys.typography.body.fontFamily,
  };

  const trackStyle: CSSProperties = {
    ...sketchHostStyle,
    display: 'inline-block',
    boxSizing: 'border-box',
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
    flexShrink: 0,
    ...focusRingStyle(focused, c.stroke.focus),
    ...style,
  };

  const ref = useMergedRefs(sketchRef, forwardedRef);

  return (
    <span style={fieldStyle}>
      <span style={trackStyle}>
        <SketchSurface
          drawable={drawable}
          width={size.width}
          height={size.height}
          strokeColor={trackStroke}
          strokeWidth={SKETCH_STROKE_WIDTH}
          fillColor={trackFill}
          fillRendering="fill"
        />
        {thumb && (
          <SketchSurface
            drawable={thumb}
            width={size.width}
            height={size.height}
            strokeColor={thumbColor}
            strokeWidth={SKETCH_STROKE_WIDTH}
            fillColor={thumbColor}
            fillRendering="fill"
          />
        )}
        <input
          {...rest}
          ref={ref}
          type="checkbox"
          role="switch"
          id={inputId}
          checked={isChecked}
          aria-checked={isChecked}
          disabled={disabled}
          style={hiddenInputStyle(disabled)}
          onChange={handleChange}
          {...handlers}
        />
      </span>
      {label !== undefined && (
        <Label htmlFor={inputId} style={controlLabelStyle(disabled, c.text)}>
          {label}
        </Label>
      )}
    </span>
  );
});
