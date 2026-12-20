import { tokens } from '@ghds/tokens';
import type { CSSProperties } from 'react';
import { SKETCH_STROKE_WIDTH } from '../sketch/sketchStroke.js';
import { textStyle } from './typography.js';

/**
 * Lays a native input invisibly over the sketch that draws it, so the browser
 * still handles clicks, keys, focus and form value.
 */
export function hiddenInputStyle(disabled: boolean): CSSProperties {
  return {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    margin: 0,
    opacity: 0,
    cursor: disabled ? 'not-allowed' : 'pointer',
  };
}

/**
 * The ring a control draws around itself while focused. Spread it before the
 * consumer's `style` so they can still replace it.
 */
export function focusRingStyle(focused: boolean, color: string): CSSProperties {
  return {
    outline: focused ? `${SKETCH_STROKE_WIDTH}px solid ${color}` : 'none',
    outlineOffset: tokens.sys.spacing.xs,
  };
}

/** The label beside a checkbox, radio, switch or slider. */
export function controlLabelStyle(
  disabled: boolean,
  colors: { label: string; disabled: string },
): CSSProperties {
  return {
    color: disabled ? colors.disabled : colors.label,
    fontFamily: tokens.sys.typography.body.fontFamily,
    fontSize: tokens.sys.typography.body.fontSize,
  };
}

/** The label above a text field, select or one-time-code input. */
export function fieldLabelStyle(color: string): CSSProperties {
  return { color, ...textStyle('label', { weight: true }) };
}

/** The error text under a field. */
export function fieldErrorStyle(color: string): CSSProperties {
  return { color, ...textStyle('caption', { weight: true }) };
}
