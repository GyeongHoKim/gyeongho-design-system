import type { IconName } from '@ghds/icons';
import { tokens } from '@ghds/tokens';
import { type CSSProperties, forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { useMergedRefs } from '../hooks/useMergedRefs.js';
import { useSketch } from '../hooks/useSketch.js';
import { cssVars } from '../lib/cssVars.js';
import { toPx } from '../lib/units.js';
import { Icon } from './Icon.js';
import { SketchSurface, sketchHostStyle } from './SketchSurface.js';

/** Severity of an {@link Alert}. */
export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Severity. Defaults to `'info'`. */
  variant?: AlertVariant;
  /** Optional bold title. */
  title?: ReactNode;
  /** Message body. */
  children?: ReactNode;
  /** When provided, renders a dismiss button that calls this. */
  onDismiss?: () => void;
  /**
   * Accessible name of the dismiss button. Defaults to `'Dismiss'`; pass a
   * translated string (for example `'닫기'`) to localize it. An empty or blank string
   * falls back to the default, since the button must keep a name.
   */
  dismissLabel?: string;
  /**
   * Accessible name of the severity icon, so assistive technology announces the
   * severity (WCAG 1.3.1). Defaults to an English word per variant (`Info`,
   * `Success`, `Warning`, `Error`); pass a translated string to localize it.
   * Pass `''` to keep the icon decorative when the title already names it.
   */
  variantLabel?: string;
}

const alert = tokens.comp.alert;

const DEFAULT_DISMISS_LABEL = 'Dismiss';
const c = cssVars.comp.alert;
const STROKE_WIDTH = toPx(tokens.sys.border.width.default);
const INSET = STROKE_WIDTH;

const ICON: Record<AlertVariant, IconName> = {
  info: 'info',
  success: 'check',
  warning: 'warning',
  danger: 'warning',
};

/** Default (English) accessible names of the severity icons. */
const DEFAULT_VARIANT_LABEL: Record<AlertVariant, string> = {
  info: 'Info',
  success: 'Success',
  warning: 'Warning',
  danger: 'Error',
};

/**
 * A hand-drawn inline alert/banner. A sketchy box (`@ghds/sketch-core`) with a
 * severity-coloured outline and icon plus a message. Danger alerts use
 * `role="alert"` (assertive); the rest use `role="status"` (polite). The
 * severity icon carries an accessible name (`variantLabel`, localizable) so the
 * severity is announced even without a title. Colours,
 * padding, and sketch parameters come from `@ghds/tokens` (`comp.alert.*`).
 */
export const Alert = forwardRef<HTMLDivElement, AlertProps>(function Alert(
  { variant = 'info', title, children, onDismiss, dismissLabel, variantLabel, style, ...rest },
  forwardedRef,
) {
  const {
    ref: sketchRef,
    drawable,
    size,
  } = useSketch<HTMLDivElement>({
    fillStyle: 'solid',
    roughness: alert.sketch.roughness,
    bowing: alert.sketch.bowing,
    inset: INSET,
  });
  const ref = useMergedRefs(sketchRef, forwardedRef);

  const rootStyle: CSSProperties = {
    ...sketchHostStyle,
    display: 'flex',
    alignItems: 'flex-start',
    gap: alert.gap,
    boxSizing: 'border-box',
    padding: alert.padding,
    color: c.text.body,
    fontFamily: tokens.sys.typography.body.fontFamily,
    fontSize: tokens.sys.typography.body.fontSize,
    lineHeight: String(tokens.sys.typography.body.lineHeight),
    ...style,
  };

  const titleStyle: CSSProperties = {
    color: c.text.title,
    fontWeight: tokens.sys.typography.label.fontWeight,
  };

  return (
    // `role` is spread-then-overridden so the variant-derived live-region role
    // always wins over an incidental caller-supplied role.
    <div ref={ref} style={rootStyle} {...rest} role={variant === 'danger' ? 'alert' : 'status'}>
      <SketchSurface
        drawable={drawable}
        width={size.width}
        height={size.height}
        strokeColor={c.stroke[variant]}
        strokeWidth={STROKE_WIDTH}
        fillColor={c.bg}
        fillRendering="fill"
      />
      <span style={{ position: 'relative', display: 'inline-flex', color: c.icon[variant] }}>
        <Icon
          name={ICON[variant]}
          size="sm"
          label={variantLabel ?? DEFAULT_VARIANT_LABEL[variant]}
        />
      </span>
      <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
        {title !== undefined && <div style={titleStyle}>{title}</div>}
        {children !== undefined && <div>{children}</div>}
      </div>
      {onDismiss && (
        <button
          type="button"
          aria-label={dismissLabel?.trim() || DEFAULT_DISMISS_LABEL}
          onClick={onDismiss}
          style={{
            position: 'relative',
            display: 'inline-flex',
            padding: 0,
            border: 'none',
            background: 'transparent',
            color: c.text.body,
            cursor: 'pointer',
          }}
        >
          <Icon name="close" size="sm" />
        </button>
      )}
    </div>
  );
});
