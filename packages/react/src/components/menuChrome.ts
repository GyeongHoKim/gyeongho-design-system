import { tokens } from '@ghds/tokens';
import type { CSSProperties } from 'react';
import type { UseSketchParams } from '../hooks/useSketch.js';
import { cssVars } from '../lib/cssVars.js';
import { SKETCH_INSET, SKETCH_STROKE_WIDTH } from '../lib/sketchStroke.js';
import { type SketchSurfaceProps, sketchHostStyle } from './SketchSurface.js';

// Menu and NavMenu look the same and differ only in semantics, so they share
// the trigger and panel styles from comp.menu.

const menu = tokens.comp.menu;
const c = cssVars.comp.menu;

export const menuTriggerSketch: UseSketchParams = {
  fillStyle: 'solid',
  roughness: menu.sketch.roughness,
  bowing: menu.sketch.bowing,
  inset: SKETCH_INSET,
};

export const menuTriggerSurface: Pick<
  SketchSurfaceProps,
  'strokeColor' | 'strokeWidth' | 'fillColor' | 'fillRendering'
> = {
  strokeColor: c.trigger.stroke.default,
  strokeWidth: SKETCH_STROKE_WIDTH,
  fillColor: c.trigger.bg.default,
  fillRendering: 'fill',
};

export const menuTriggerStyle: CSSProperties = {
  ...sketchHostStyle,
  display: 'inline-flex',
  alignItems: 'center',
  gap: tokens.sys.spacing.xs,
  boxSizing: 'border-box',
  padding: `${menu.trigger.padding.vertical} ${menu.trigger.padding.horizontal}`,
  border: 'none',
  background: 'transparent',
  color: c.trigger.text.default,
  cursor: 'pointer',
  fontFamily: tokens.sys.typography.label.fontFamily,
  fontSize: tokens.sys.typography.label.fontSize,
  fontWeight: tokens.sys.typography.label.fontWeight,
  lineHeight: String(tokens.sys.typography.label.lineHeight),
};

/**
 * The panel's box without `display` or layout: Menu stacks its items on the
 * panel itself, NavMenu on the list inside it.
 */
export const menuPanelStyle: CSSProperties = {
  zIndex: menu.panel.zIndex,
  minWidth: menu.panel.minWidth,
  boxSizing: 'border-box',
  padding: menu.panel.padding,
  background: c.panel.bg,
  border: `${SKETCH_STROKE_WIDTH}px solid ${c.panel.stroke}`,
  borderRadius: menu.panel.radius,
  boxShadow: c.panel.shadow,
};
