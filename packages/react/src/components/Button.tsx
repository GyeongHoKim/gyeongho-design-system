import { tokens } from '@ghds/tokens';
import { Slot, Slottable } from '@radix-ui/react-slot';
import type React from 'react';
import {
  type ButtonHTMLAttributes,
  type CSSProperties,
  cloneElement,
  forwardRef,
  isValidElement,
  type MouseEventHandler,
  useState,
} from 'react';
import { useMergedRefs } from '../hooks/useMergedRefs.js';
import { useSketch } from '../hooks/useSketch.js';
import { cssVars } from '../lib/cssVars.js';
import { onFillStyle } from '../lib/forcedColors.js';
import { toPx } from '../lib/units.js';
import { SketchSurface, sketchHostStyle } from './SketchSurface.js';

/** Visual intent of the button. */
export type ButtonVariant = 'primary' | 'danger' | 'neutral';

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color'> {
  /** Visual intent. Defaults to `'primary'`. */
  variant?: ButtonVariant;
  /**
   * Render as the single child element (Radix `Slot`) instead of a `<button>`,
   * e.g. to make a link look like a button while keeping its semantics:
   *
   * ```tsx
   * <Button asChild variant="primary">
   *   <a href="/docs/">Get started</a>
   * </Button>
   * ```
   *
   * Combined with `disabled`, the slotted element gets `aria-disabled="true"`
   * and clicks, middle-clicks and keyboard Enter are cancelled before any of
   * the child's click handlers (capture or bubble phase) run. It stays
   * focusable so assistive technology can still discover it. A link keeps its
   * `href`, so it can still be opened from the context menu, dragged, or
   * followed by crawlers; drop `href` from the child while disabled if it must
   * not be followable at all.
   */
  asChild?: boolean;
}

/** Capture-phase click handlers a slotted child may carry. */
interface CaptureHandlers {
  onClickCapture?: MouseEventHandler<Element>;
  onAuxClickCapture?: MouseEventHandler<Element>;
}

// Sketch numerics + dimensions (theme-independent) come from the raw token
// object; colors come from `c` as CSS-variable references so dark mode applies.
const button = tokens.comp.button;
const c = cssVars.comp.button;
const STROKE_WIDTH = toPx(tokens.sys.border.width.default);
const INSET = STROKE_WIDTH;

interface ButtonColors {
  readonly stroke: string;
  readonly text: string;
  readonly fill?: string;
}

interface VariantTokens {
  readonly fill: { default: string; hover: string; active: string };
  readonly stroke: string;
  readonly text: string;
  /** Whether the resting state is filled (`primary`/`danger`) or outline (`neutral`). */
  readonly filledAtRest: boolean;
}

const VARIANTS: Record<ButtonVariant, VariantTokens> = {
  primary: {
    fill: { default: c.bg.primary.default, hover: c.bg.primary.hover, active: c.bg.primary.active },
    stroke: c.stroke.primary,
    text: c.text.primary,
    filledAtRest: true,
  },
  danger: {
    fill: { default: c.bg.danger.default, hover: c.bg.danger.hover, active: c.bg.danger.active },
    stroke: c.stroke.danger,
    text: c.text.danger,
    filledAtRest: true,
  },
  neutral: {
    fill: {
      default: c.bg.neutral.default,
      hover: c.bg.neutral.hover,
      active: c.bg.neutral.active,
    },
    stroke: c.stroke.neutral,
    text: c.text.neutral,
    filledAtRest: false,
  },
};

interface InteractionState {
  readonly hovered: boolean;
  readonly pressed: boolean;
}

function resolveColors(
  variant: ButtonVariant,
  state: InteractionState,
  disabled: boolean,
): ButtonColors {
  const v = VARIANTS[variant];
  if (disabled) {
    return {
      stroke: c.stroke.neutral,
      text: c.text.disabled,
      fill: variant === 'neutral' ? undefined : c.bg.primary.disabled,
    };
  }
  const fill = state.pressed ? v.fill.active : state.hovered ? v.fill.hover : v.fill.default;
  // Outline variants stay unfilled until hovered/pressed.
  const showFill = v.filledAtRest || state.hovered || state.pressed;
  return { stroke: v.stroke, text: v.text, fill: showFill ? fill : undefined };
}

/**
 * A hand-drawn button. Its sketchy outline + fill come from `@ghds/sketch-core`
 * (via {@link useSketch}); every color, padding, radius, typography and sketch
 * parameter is sourced from `@ghds/tokens` (`comp.button.*` / `sys.*`). The
 * accessible `<button>` (or a slotted element via `asChild`) carries all native
 * keyboard/focus behaviour; the SVG is purely decorative (`aria-hidden`).
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    asChild = false,
    children,
    disabled = false,
    style,
    onMouseEnter,
    onMouseLeave,
    onMouseDown,
    onMouseUp,
    onBlur,
    onFocus,
    onClickCapture,
    onAuxClickCapture,
    type,
    ...rest
  },
  forwardedRef,
) {
  const [state, setState] = useState<InteractionState>({ hovered: false, pressed: false });
  const [focused, setFocused] = useState(false);

  const {
    ref: sketchRef,
    drawable,
    size,
  } = useSketch<HTMLButtonElement>({
    fillStyle: 'solid',
    roughness: button.sketch.roughness,
    bowing: button.sketch.bowing,
    inset: INSET,
  });

  const colors = resolveColors(variant, state, disabled);

  const rootStyle: CSSProperties = {
    // `position: relative` + `isolation: isolate` — scopes the `SketchSurface`
    // (`z-index: -1`) to this button so an opaque ancestor can't paint over it.
    ...sketchHostStyle,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxSizing: 'border-box',
    padding: `${button.padding.vertical} ${button.padding.horizontal}`,
    border: 'none',
    background: 'transparent',
    appearance: 'none',
    cursor: disabled ? 'not-allowed' : 'pointer',
    color: colors.text,
    ...(VARIANTS[variant].filledAtRest && !disabled ? onFillStyle : {}),
    fontFamily: tokens.sys.typography.label.fontFamily,
    fontSize: tokens.sys.typography.label.fontSize,
    fontWeight: tokens.sys.typography.label.fontWeight,
    lineHeight: String(tokens.sys.typography.label.lineHeight),
    outline: focused ? `${STROKE_WIDTH}px solid ${c.focus.ring}` : 'none',
    outlineOffset: tokens.sys.spacing.xs,
    ...style,
  };

  const surface = (
    <SketchSurface
      drawable={drawable}
      width={size.width}
      height={size.height}
      strokeColor={colors.stroke}
      strokeWidth={STROKE_WIDTH}
      fillColor={colors.fill}
      fillRendering="fill"
      placeholderRadius={0}
    />
  );

  const handlers = {
    onMouseEnter: (event: React.MouseEvent<HTMLButtonElement>) => {
      setState((s) => ({ ...s, hovered: true }));
      onMouseEnter?.(event);
    },
    onMouseLeave: (event: React.MouseEvent<HTMLButtonElement>) => {
      setState({ hovered: false, pressed: false });
      onMouseLeave?.(event);
    },
    onMouseDown: (event: React.MouseEvent<HTMLButtonElement>) => {
      setState((s) => ({ ...s, pressed: true }));
      onMouseDown?.(event);
    },
    onMouseUp: (event: React.MouseEvent<HTMLButtonElement>) => {
      setState((s) => ({ ...s, pressed: false }));
      onMouseUp?.(event);
    },
    onFocus: (event: React.FocusEvent<HTMLButtonElement>) => {
      setFocused(true);
      onFocus?.(event);
    },
    onBlur: (event: React.FocusEvent<HTMLButtonElement>) => {
      setFocused(false);
      setState({ hovered: false, pressed: false });
      onBlur?.(event);
    },
  };

  const ref = useMergedRefs(sketchRef, forwardedRef);

  if (asChild) {
    // A slotted element (typically an `<a href>`) can't be natively disabled, so
    // cancel activation in the capture phase and stop the default action
    // (navigation) when `disabled`.
    const blockWhenDisabled =
      <E extends Element>(forward?: MouseEventHandler<E>) =>
      (event: React.MouseEvent<E>) => {
        if (disabled) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        forward?.(event);
      };
    // Radix `Slot` composes handlers child-first, so the child's own capture
    // handlers would still run before ours. When disabled, replace them on the
    // child so nothing on it sees the cancelled activation.
    const slotted =
      disabled && isValidElement<CaptureHandlers>(children)
        ? cloneElement(children, {
            onClickCapture: blockWhenDisabled<Element>(),
            onAuxClickCapture: blockWhenDisabled<Element>(),
          })
        : children;
    return (
      <Slot
        ref={ref}
        style={rootStyle}
        data-variant={variant}
        aria-disabled={disabled || undefined}
        {...handlers}
        {...rest}
        onClickCapture={blockWhenDisabled(onClickCapture)}
        onAuxClickCapture={blockWhenDisabled(onAuxClickCapture)}
      >
        {surface}
        <Slottable>{slotted}</Slottable>
      </Slot>
    );
  }

  return (
    <button
      ref={ref}
      type={type ?? 'button'}
      style={rootStyle}
      data-variant={variant}
      disabled={disabled}
      {...handlers}
      {...rest}
      onClickCapture={onClickCapture}
      onAuxClickCapture={onAuxClickCapture}
    >
      {surface}
      <span style={{ position: 'relative' }}>{children}</span>
    </button>
  );
});
