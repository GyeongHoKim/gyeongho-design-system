import { tokens } from '@ghds/tokens';
import type { CSSProperties } from 'react';
import { cssVars } from '../lib/cssVars.js';
import { paperEdgeStyle } from '../lib/forcedColors.js';

export type CardVariant = 'plain' | 'sticky' | 'lined';
export type CardTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
export type CardFastener = 'none' | 'tape' | 'pin';
export type CardTilt = 'none' | 'left' | 'right';

const c = cssVars.comp.card;

/**
 * Layout and body typography of the `plain` Card. Resolved token values, as the
 * plain card has always rendered them.
 */
export const cardBodyStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: tokens.comp.card.gap,
  boxSizing: 'border-box',
  color: c.text.body,
  fontFamily: tokens.sys.typography.body.fontFamily,
  fontSize: tokens.sys.typography.body.fontSize,
  fontWeight: tokens.sys.typography.body.fontWeight,
  lineHeight: String(tokens.sys.typography.body.lineHeight),
};

const body = cssVars.sys.typography.body;

/** Layout and body typography of the paper variants, overridable through CSS variables. */
const paperBodyStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: c.gap,
  boxSizing: 'border-box',
  color: c.text.body,
  fontFamily: body.fontFamily,
  fontSize: body.fontSize,
  fontWeight: body.fontWeight,
  lineHeight: body.lineHeight,
};

/**
 * CSS angle expression for a paper variant's lean. The tilt tokens are
 * unitless degrees, so the angle is composed with `calc()`.
 */
export function tiltAngle(variant: 'sticky' | 'lined', tilt: CardTilt): string {
  if (tilt === 'none') return '0deg';
  const amount = c.tilt[variant];
  return tilt === 'left' ? `calc(${amount} * -1deg)` : `calc(${amount} * 1deg)`;
}

export interface PaperStyleOptions {
  variant: 'sticky' | 'lined';
  tone: CardTone;
  tilt: CardTilt;
  fastener: CardFastener;
}

/**
 * Margin line of the lined paper, rendered as an aria-hidden element so it
 * follows the inline-start edge (left in LTR, right in RTL) like the padding.
 */
export const linedMarginStyle: CSSProperties = {
  position: 'absolute',
  insetBlock: 0,
  insetInlineStart: c.lined.margin.offset,
  inlineSize: c.lined.margin.width,
  backgroundColor: c.lined.margin.color,
  pointerEvents: 'none',
  // Under the in-flow content, above the paper (the lined root isolates its stacking).
  zIndex: -1,
};

/**
 * Edge of a paper card in high contrast mode (GHD-143), where the browser drops
 * the paper colour and the shadow. A layer of its own, as the card's focus ring
 * is an outline on the root; it follows the folded corner and the tilt.
 */
export const paperEdgeLayerStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  borderRadius: 'inherit',
  pointerEvents: 'none',
  ...paperEdgeStyle,
};

function linedPaper(): CSSProperties {
  const { rule, padding } = c.lined;
  const ruleStart = `calc(${rule.gap} - ${rule.width})`;
  // Rules are symmetric, so a physical gradient is fine in either direction.
  const rules = `repeating-linear-gradient(180deg, transparent 0, transparent ${ruleStart}, ${rule.color} ${ruleStart}, ${rule.color} ${rule.gap})`;
  return {
    backgroundColor: c.lined.bg,
    backgroundImage: rules,
    backgroundPosition: `0 ${padding.top}`,
    backgroundSize: `100% ${rule.gap}`,
    backgroundRepeat: 'repeat',
    // Scopes the margin line's `z-index: -1` to the card, above the paper background.
    isolation: 'isolate',
    borderRadius: c.lined.radius,
    boxShadow: c.lined.shadow,
    // No flex gap: it would push every child after the first off the rules.
    gap: 0,
    paddingBlockStart: padding.top,
    paddingInlineEnd: padding.inline,
    paddingBlockEnd: padding.bottom,
    paddingInlineStart: padding.start,
  };
}

function stickyPaper(tone: CardTone): CSSProperties {
  const { radius, padding } = c.sticky;
  return {
    backgroundColor: c.sticky.bg[tone],
    // top-left, top-right, bottom-right, bottom-left: the fold sits bottom-left.
    borderRadius: `${radius.small} ${radius.small} ${radius.small} ${radius.fold}`,
    boxShadow: c.sticky.shadow,
    paddingBlockStart: padding.top,
    paddingInline: padding.inline,
    paddingBlockEnd: padding.bottom,
  };
}

/** Swings a lifted or tilted card from its top edge, where the fastener holds it. */
export function fastenerPivotStyle(fastener: CardFastener): CSSProperties {
  return fastener === 'none' ? {} : { transformOrigin: '50% 0' };
}

/**
 * Inline style for a `sticky` or `lined` paper card. Never sets `overflow`, so
 * fasteners can overhang the top edge.
 */
export function paperStyle({ variant, tone, tilt, fastener }: PaperStyleOptions): CSSProperties {
  return {
    ...paperBodyStyle,
    position: 'relative',
    ...(variant === 'sticky' ? stickyPaper(tone) : linedPaper()),
    ...(tilt !== 'none' ? { transform: `rotate(${tiltAngle(variant, tilt)})` } : {}),
    ...fastenerPivotStyle(fastener),
  };
}
