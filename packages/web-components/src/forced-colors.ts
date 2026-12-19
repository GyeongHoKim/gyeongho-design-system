import { css } from 'lit';

/*
 * High contrast mode (forced colors, GHD-137). `@ghds/tokens/css` maps the colour
 * tokens to CSS system colours in that mode, which covers the hand-drawn SVGs. The
 * declarations here cover what the browser itself changes. Use them inside a rule:
 * `.item.highlighted { ${highlightedRow} }`.
 */

/**
 * For an element whose label sits on an accent fill. The browser draws text on a
 * plate in the page colour, which would hide the label, so the element keeps its
 * own colours: the tokens already hold the user's palette.
 */
export const onFill = css`
  forced-color-adjust: none;
`;

/**
 * For a highlighted or selected row that is marked by its background alone. The
 * browser removes that background but paints a transparent outline in the text
 * colour, so the row gets a ring. Nothing shows in normal mode.
 */
export const highlightedRow = css`
  outline: var(--sys-border-width-default) solid transparent;
  outline-offset: calc(-1 * var(--sys-border-width-default));
`;

/**
 * For a surface marked by its fill and shadow alone, such as a paper card. The
 * browser removes both, but paints a transparent outline in the text colour, so
 * the surface keeps its edge. Nothing shows in normal mode.
 */
export const paperEdge = css`
  outline: var(--sys-border-width-default) solid transparent;
  outline-offset: calc(-1 * var(--sys-border-width-default));
`;

/**
 * For the outline of an invalid field that has no error text. The danger colour is the
 * colour of every other outline there, so dashes tell the two apart. They would show in
 * normal mode, so use this inside `@media (forced-colors: active)`.
 *
 * A rounded corner is many arcs a few px long, and the pattern restarts on each, so the
 * dashes are as long as the stroke is wide and have flat ends. Longer or round-capped
 * dashes close up there, and a round cell would look solid.
 */
export const invalidStroke = css`
  stroke-dasharray: var(--sys-border-width-default);
  stroke-linecap: butt;
`;
