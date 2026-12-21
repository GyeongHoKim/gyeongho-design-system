import { tokens } from '@ghds/tokens';
import type { CSSProperties } from 'react';

/*
 * High contrast mode (forced colors, GHD-137). `@ghds/tokens/css` maps the colour
 * tokens to CSS system colours in that mode, which covers the hand-drawn SVGs. The
 * styles here cover what the browser itself changes.
 */

const RING_WIDTH = tokens.sys.border.width.default;

/**
 * For an element whose label sits on an accent fill. The browser draws text on a
 * plate in the page colour, which would hide the label, so the element keeps its
 * own colours: the tokens already hold the user's palette.
 */
export const onFillStyle: CSSProperties = { forcedColorAdjust: 'none' };

/**
 * For a highlighted or selected row that is marked by its background alone. The
 * browser removes that background but paints a transparent outline in the text
 * colour, so the row gets a ring. Nothing shows in normal mode.
 */
export const highlightedRowStyle: CSSProperties = {
  outline: `${RING_WIDTH} solid transparent`,
  outlineOffset: `-${RING_WIDTH}`,
};

/**
 * For a surface marked by its fill and shadow alone, such as a paper Card. The
 * browser removes both, but paints a transparent outline in the text colour, so
 * the surface keeps its edge. Nothing shows in normal mode.
 */
export const paperEdgeStyle: CSSProperties = {
  outline: `${RING_WIDTH} solid transparent`,
  outlineOffset: `-${RING_WIDTH}`,
};

/**
 * For the highlighted row when it is also selected: a ring in the label colour, inside
 * the accent fill. It would show in normal mode.
 */
const highlightedSelectedRowStyle: CSSProperties = {
  outline: `${RING_WIDTH} solid currentColor`,
  outlineOffset: `calc(-2 * ${RING_WIDTH})`,
};

export interface OptionRowState {
  readonly selected: boolean;
  readonly highlighted: boolean;
  readonly disabled: boolean;
  /** From `useForcedColors`. */
  readonly forcedColors: boolean;
}

/**
 * The forced colors styles for a row of a listbox, such as a Select or Combobox
 * option. A disabled row gets none of them. The selected row keeps its accent fill
 * with `onFillStyle`, which also stops the browser from painting the transparent ring,
 * so when that row is highlighted it needs the ring in its label colour instead
 * (GHD-142).
 */
export function optionRowStateStyle({
  selected,
  highlighted,
  disabled,
  forcedColors,
}: OptionRowState): CSSProperties {
  if (disabled) {
    return {};
  }
  const ring = selected && forcedColors ? highlightedSelectedRowStyle : highlightedRowStyle;
  return { ...(selected ? onFillStyle : {}), ...(highlighted ? ring : {}) };
}

/**
 * Dashes for the outline of an invalid field that has no error text. The danger colour
 * is the colour of every other outline there, so the dashes tell the two apart. They
 * would show in normal mode, so use them with `useForcedColors`.
 *
 * They are as long as the stroke is wide, and `SketchSurface` gives dashes flat ends, so
 * they also show on the short arcs of a rounded corner, as in `@ghds/web-components`.
 */
export const invalidStrokeDasharray = tokens.sys.border.width.default;
