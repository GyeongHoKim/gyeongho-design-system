import { toPx } from '@ghds/core';
import { tokens } from '@ghds/tokens';
import { Label } from '@radix-ui/react-label';
import {
  type ChangeEvent,
  type CSSProperties,
  forwardRef,
  type InputHTMLAttributes,
  useContext,
  useRef,
  useState,
} from 'react';
import { useClientLayoutEffect } from '../hooks/useClientLayoutEffect.js';
import { useFieldId } from '../hooks/useFieldId.js';
import { useInteractionState } from '../hooks/useInteractionState.js';
import { useMergedRefs } from '../hooks/useMergedRefs.js';
import { controlLabelStyle, focusRingStyle, hiddenInputStyle } from '../lib/controlStyles.js';
import { cssVars } from '../lib/cssVars.js';
import { SketchSurface, sketchHostStyle } from '../sketch/SketchSurface.js';
import { SKETCH_INSET, SKETCH_STROKE_WIDTH } from '../sketch/sketchStroke.js';
import { useSketch } from '../sketch/useSketch.js';
import { CheckboxGroupContext } from './CheckboxGroup.js';
import { Icon } from './Icon.js';

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  /** Visible label. Associated to the input via Radix `Label` for accessibility. */
  label?: string;
  /**
   * Shows the mixed state. DOM-only; there is no HTML attribute for it, so it
   * is set as `element.indeterminate` on the `<input>`. It leaves `checked` and
   * the form value alone.
   */
  indeterminate?: boolean;
  /** Identifies this checkbox within a `CheckboxGroup`. Ignored standalone. */
  value?: string;
}

const checkbox = tokens.comp.checkbox;
const c = cssVars.comp.checkbox;
const SIZE = toPx(tokens.comp.checkbox.size);

/**
 * Box colours. `marked` is true when the box is checked or indeterminate, so
 * the mixed state uses the checked palette like a native checkbox and its
 * `minus` keeps contrast against the fill (GHD-97).
 */
function resolveColors(marked: boolean, hovered: boolean, disabled: boolean) {
  if (disabled) {
    return {
      stroke: c.stroke.disabled,
      fill: marked ? c.bg.checked.disabled : c.bg.unchecked.disabled,
    };
  }
  return {
    stroke: hovered ? c.stroke.hover : marked ? c.stroke.checked : c.stroke.default,
    fill: marked ? (hovered ? c.bg.checked.hover : c.bg.checked.default) : c.bg.unchecked.default,
  };
}

/**
 * A hand-drawn checkbox. The box comes from `@ghds/sketch-core` (via
 * {@link useSketch}) and the mark is the `check` or `minus` {@link Icon}. A
 * real `<input type="checkbox">` handles keyboard, focus and form behavior;
 * the box and mark are `aria-hidden`.
 *
 * Works controlled (`checked`/`onChange`) or uncontrolled (`defaultChecked`),
 * like a native input. Inside a `CheckboxGroup`, `checked` follows whether the
 * group's `value` array holds this checkbox's `value`, and the group's
 * `onValueChange` fires alongside any `onChange` passed here.
 */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  {
    label,
    indeterminate = false,
    value,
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
  const group = useContext(CheckboxGroupContext);

  const { hovered, focused, handlers } = useInteractionState<HTMLInputElement>({
    onMouseEnter,
    onMouseLeave,
    onFocus,
    onBlur,
  });
  const [internalChecked, setInternalChecked] = useState(defaultChecked ?? false);
  const [internalIndeterminate, setInternalIndeterminate] = useState(indeterminate);
  const inputRef = useRef<HTMLInputElement>(null);

  const groupChecked = group && value !== undefined ? group.value.includes(value) : undefined;
  const isChecked = groupChecked ?? checked ?? internalChecked;
  const isDisabled = disabled || group?.disabled === true;

  // Mirrors native checkbox activation: clicking clears `indeterminate`, so we
  // track it as internal state (like `internalChecked`) rather than trusting
  // the `indeterminate` prop to still match the real DOM property after a click.
  // A changed prop replaces it during render, so the frame that shows the new
  // prop already draws its mark.
  const [prevIndeterminate, setPrevIndeterminate] = useState(indeterminate);
  if (indeterminate !== prevIndeterminate) {
    setPrevIndeterminate(indeterminate);
    setInternalIndeterminate(indeterminate);
  }

  useClientLayoutEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = internalIndeterminate;
    }
  }, [internalIndeterminate]);

  const {
    ref: sketchRef,
    drawable,
    size,
  } = useSketch<HTMLInputElement>({
    shape: 'rectangle',
    roughness: checkbox.sketch.roughness,
    bowing: checkbox.sketch.bowing,
    fillStyle: 'solid',
    inset: SKETCH_INSET,
  });

  const colors = resolveColors(isChecked || internalIndeterminate, hovered, isDisabled);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.checked;
    if (group && value !== undefined) {
      const nextValue = next ? [...group.value, value] : group.value.filter((v) => v !== value);
      group.onValueChange(nextValue);
    } else if (checked === undefined) {
      setInternalChecked(next);
    }
    setInternalIndeterminate(false);
    onChange?.(event);
  };

  const fieldStyle: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: checkbox.gap,
    fontFamily: tokens.sys.typography.body.fontFamily,
    cursor: isDisabled ? 'not-allowed' : 'pointer',
  };

  const boxStyle: CSSProperties = {
    ...sketchHostStyle,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxSizing: 'border-box',
    width: SIZE,
    height: SIZE,
    flexShrink: 0,
    ...focusRingStyle(focused, c.stroke.focus),
    ...style,
  };

  const ref = useMergedRefs(sketchRef, inputRef, forwardedRef);

  return (
    <span style={fieldStyle}>
      <span style={boxStyle}>
        <SketchSurface
          drawable={drawable}
          width={size.width}
          height={size.height}
          strokeColor={colors.stroke}
          strokeWidth={SKETCH_STROKE_WIDTH}
          fillColor={colors.fill}
          fillRendering="fill"
        />
        {(isChecked || internalIndeterminate) && (
          <Icon
            name={internalIndeterminate ? 'minus' : 'check'}
            size="sm"
            style={{ color: c.mark }}
          />
        )}
        <input
          ref={ref}
          type="checkbox"
          id={inputId}
          value={value}
          checked={isChecked}
          disabled={isDisabled}
          style={hiddenInputStyle(isDisabled)}
          onChange={handleChange}
          {...handlers}
          {...rest}
        />
      </span>
      {label !== undefined && (
        <Label htmlFor={inputId} style={controlLabelStyle(isDisabled, c.text)}>
          {label}
        </Label>
      )}
    </span>
  );
});
